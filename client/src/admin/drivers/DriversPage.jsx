import { useState } from 'react';
import { banDriver, listDrivers, reinstateDriver } from '../../shared/services/api.js';
import AccountsList from '../dashboard/AccountsList.jsx';
import { displayPhone } from '../dashboard/adminFormat.js';
import DriverDetailsDialog from './DriverDetailsDialog.jsx';

// Outside the component so they stay the same object between renders (AccountsList reloads when load changes).
const loadDrivers = () => listDrivers(); // approved + suspended; pending ones are on Driver approvals
const isSuspended = (driver) => driver.approval === 'inactive';
const driverMeta = (driver) => `${driver.city} · ${driver.level} · ${displayPhone(driver.phone)}`;

// /admin/drivers: watch approved drivers, open their details, and suspend bad ones.
// "128 rides" from the design comes once trips exist (a later feature).
export default function DriversPage() {
  const [openId, setOpenId] = useState(null); // driver whose details pop-up is open

  return (
    <>
      <AccountsList
        title="Drivers"
        subtitle="Monitor drivers and suspend bad ones"
        load={loadDrivers}
        ban={banDriver}
        reinstate={reinstateDriver}
        isBanned={isSuspended}
        meta={driverMeta}
        bannedLabel="Suspended"
        emptyText="No approved drivers yet."
        onOpen={(driver) => setOpenId(driver.id)}
      />
      <DriverDetailsDialog driverId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
