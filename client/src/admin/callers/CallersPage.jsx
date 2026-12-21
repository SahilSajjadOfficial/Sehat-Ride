import { useState } from 'react';
import { banCaller, listCallers, reinstateCaller } from '../../shared/services/api.js';
import AccountsList from '../dashboard/AccountsList.jsx';
import { displayPhone } from '../dashboard/adminFormat.js';
import CallerDetailsDialog from './CallerDetailsDialog.jsx';

const isBanned = (caller) => caller.isBanned;
const callerMeta = (caller) => displayPhone(caller.phone);

// /admin/callers: open a caller's details, and spot and remove fake callers.
// "Flagged" and "4 reports" from the design come once callers can be reported (a later feature).
export default function CallersPage() {
  const [openCaller, setOpenCaller] = useState(null); // caller whose details pop-up is open

  return (
    <>
      <AccountsList
        title="Callers"
        subtitle="Spot and remove fake callers"
        load={listCallers}
        ban={banCaller}
        reinstate={reinstateCaller}
        isBanned={isBanned}
        meta={callerMeta}
        bannedLabel="Banned"
        emptyText="No callers yet."
        onOpen={setOpenCaller}
      />
      <CallerDetailsDialog caller={openCaller} onClose={() => setOpenCaller(null)} />
    </>
  );
}
