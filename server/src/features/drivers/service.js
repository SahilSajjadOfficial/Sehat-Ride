import path from 'node:path';
import { pool } from '../../db.js';
import { httpError } from '../../middleware/errorHandler.js';

// Stored file paths ("uploads/drivers/<name>") are relative to the server folder.
const SERVER_DIR = path.join(import.meta.dirname, '../../..');

const LIST_COLUMNS = `u.id, u.full_name, u.phone, d.city, d.level, d.approval, d.created_at`;

// What the admin pages show for one driver in a list.
function toListItem(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    city: row.city,
    level: row.level,
    approval: row.approval,
    submittedAt: row.created_at,
  };
}

// approval given → only those drivers (e.g. 'pending', oldest first so nobody waits forever).
// No approval → every approved or suspended driver (the Drivers page), newest first.
// Rejected applications show on neither page; they come back as 'pending' when resubmitted.
export async function listDrivers(approval) {
  const { rows } = approval
    ? await pool.query(
        `SELECT ${LIST_COLUMNS} FROM driver_profiles d JOIN users u ON u.id = d.user_id
         WHERE d.approval = $1 ORDER BY d.created_at`,
        [approval],
      )
    : await pool.query(
        `SELECT ${LIST_COLUMNS} FROM driver_profiles d JOIN users u ON u.id = d.user_id
         WHERE d.approval IN ('approved', 'inactive') ORDER BY d.created_at DESC`,
      );
  return rows.map(toListItem);
}

// Sidebar badge + Overview cards.
export async function countDrivers() {
  const { rows } = await pool.query(
    `SELECT count(*) FILTER (WHERE approval = 'pending')  AS pending,
            count(*) FILTER (WHERE approval = 'approved') AS active
     FROM driver_profiles`,
  );
  return { pending: Number(rows[0].pending), active: Number(rows[0].active) };
}

// Reads one driver's full row, or 404.
async function findDriver(id) {
  const { rows } = await pool.query(
    `SELECT ${LIST_COLUMNS}, d.cnic, d.licence_no, d.equipment,
            d.cnic_front_path, d.cnic_back_path, d.licence_path, d.photo_paths
     FROM driver_profiles d JOIN users u ON u.id = d.user_id
     WHERE u.id = $1`,
    [id],
  );
  if (!rows[0]) throw httpError(404, 'Driver not found');
  return rows[0];
}

// Every stored file path of a driver, in the order the Documents pop-up shows them.
function filePaths(row) {
  return [row.cnic_front_path, row.cnic_back_path, row.licence_path, ...row.photo_paths];
}

// Details for the admin's driver pop-up. Files are sent as bare names ("<id>.jpg"), not server paths.
export async function getDriver(id) {
  const row = await findDriver(id);
  return {
    ...toListItem(row),
    cnic: row.cnic,
    licenceNo: row.licence_no,
    equipment: row.equipment, // keys, e.g. ['oxygen', 'defibrillator']; the client shows the labels
    files: {
      cnicFront: path.basename(row.cnic_front_path),
      cnicBack: path.basename(row.cnic_back_path),
      licence: path.basename(row.licence_path),
      photos: row.photo_paths.map((p) => path.basename(p)),
    },
  };
}

// Full path of one of this driver's files. Only names that belong to this driver are allowed,
// so nobody can ask for "../../.env" or another driver's CNIC.
export async function driverFilePath(id, name) {
  const row = await findDriver(id);
  const stored = filePaths(row).find((p) => path.basename(p) === name);
  if (!stored) throw httpError(404, 'File not found');
  return path.join(SERVER_DIR, stored);
}

// Moves a driver from one approval state to another, e.g. pending → approved.
// Only from the expected state: approving twice, or reinstating someone not banned, is refused.
export async function changeApproval(id, from, to) {
  const { rows } = await pool.query(
    `UPDATE driver_profiles SET approval = $3 WHERE user_id = $1 AND approval = $2 RETURNING approval`,
    [id, from, to],
  );
  if (rows[0]) return { approval: rows[0].approval };

  await findDriver(id); // 404 if the driver does not exist at all
  throw httpError(409, `This driver is not ${from}`);
}

// Reject a pending application and save why. Nothing is deleted: the driver sees the reasons
// when they log in, fixes them and submits the form again (see auth/service.js registerDriver).
export async function rejectDriver(id, { reasons, note }) {
  const { rows } = await pool.query(
    `UPDATE driver_profiles
     SET approval = 'rejected', rejection_reasons = $2, rejection_note = $3
     WHERE user_id = $1 AND approval = 'pending'
     RETURNING approval`,
    [id, reasons, note || null],
  );
  if (rows[0]) return { approval: rows[0].approval };

  await findDriver(id); // 404 if the driver does not exist at all
  throw httpError(409, 'Only a pending application can be rejected');
}
