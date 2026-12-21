// Ambulance equipment. Used by driver signup (the checklist) and the admin driver details.
// key = the name stored in driver_profiles.equipment; label = what people see.
// The server has the same keys (server/src/features/auth/routes.js).
export const EQUIPMENT = [
  { key: 'oxygen', label: 'Oxygen' },
  { key: 'stretcher', label: 'Stretcher + first-aid kit' },
  { key: 'defibrillator', label: 'Heart monitor / defibrillator' },
  { key: 'iv_medicines', label: 'IV medicines' },
  { key: 'paramedic', label: 'Trained paramedic on board' },
];

// 'defibrillator' → 'Heart monitor / defibrillator' (an unknown key is shown as it is).
export function equipmentLabel(key) {
  return EQUIPMENT.find((item) => item.key === key)?.label ?? key;
}
