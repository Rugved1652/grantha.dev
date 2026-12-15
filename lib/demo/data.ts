const members = [
  ['01HQ8X', 'Olivia Martin', 'active'],
  ['02JP4Y', 'Jackson Lee', 'invited'],
  ['03KX6R', 'Isabella Nguyen', 'active'],
  ['04MJ3X', 'Liam Wilson', 'inactive'],
  ['05PT4W', 'Priya Singh', 'active'],
  ['06RW3T', 'Amelia Clark', 'invited'],
  ['07TD9R', 'Ethan Hall', 'active'],
  ['08UH5C', 'Hana Kato', 'inactive'],
  ['09VC3P', 'Maya Patel', 'active'],
  ['10WT8Q', 'Diego Cruz', 'active'],
  ['11XG4S', 'Ava Morgan', 'active'],
  ['12YG6H', 'Leon Rossi', 'inactive'],
];
export const users = members.map(([id, name, status], index) => ({
  id: 'usr_' + id,
  name,
  email: name.split(' ')[0].toLowerCase() + '@example.com',
  status,
  created_at: new Date(Date.UTC(2026, 3, 16 - index, 9, 30 + index))
    .toISOString()
    .replace('.000', ''),
}));
export const teams = [
  { id: 'tm_01', name: 'Design', members: 6 },
  { id: 'tm_02', name: 'Engineering', members: 6 },
];
export const projects = [
  { id: 'prj_01', team_id: 'tm_01', name: 'Mobile' },
  { id: 'prj_02', team_id: 'tm_02', name: 'Platform' },
];
