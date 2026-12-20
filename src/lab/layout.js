// Default location metadata. The live values come from the `locations` and `supplies`
// tables in Supabase; these are used when the app runs without a database.
export const LOCATIONS = [
  { key: 'bench-d', name: 'Bench D', unit: 'SD', where: 'Island 2, right side · chemicals on the overhead oak shelves, starting at the pillar end', photo: '1qM8vpFmUV00h2dsxsZy5_vj33yLHb_rP' },
  { key: 'bench-e', name: 'Bench E', unit: 'SE', where: 'Island 3, left side · chemicals on the overhead oak shelves, starting at the pillar end', photo: '16Pcyz9-MQHvsAvMJGprd2HXD9yTIVFFH' },
  { key: 'bench-g', name: 'Bench G', unit: 'SG', where: 'Island 4, left side · chemicals on the overhead oak shelves, starting at the pillar end', photo: '1N3i7LB3E0v2qlvAIcz1y7a8V0FstXsLc' },
  { key: 'bench-h', name: 'Bench H', unit: 'SH', where: 'Island 4, right side · chemicals on the overhead oak shelves, starting at the pillar end', photo: '1LdK8Bev6tQfUlq8_f1tTlF7ouUJAsEM5' },
  { key: 'big-yellow-cabinet', name: 'Big Yellow Cabinet', unit: 'BY', where: 'Tall flammables cabinet on the back wall at the end of the aisle between benches F and G, between the incubators and the electrical panel', photo: '1-FqTGDGe5hB9xwhOfIJPAhtN3OOX83a4' },
  { key: 'yellow-cabinet-bench-g', name: 'Yellow Cabinet Bench G', unit: 'YG', where: 'Under the counter on the Bench G side (yellow, single door, labelled “Alcohol”)', photo: '1VCREYUZk8dzcqxBSqjPf_VkaSx9_vmjz' },
  { key: 'yellow-cabinet-bench-f', name: 'Yellow Cabinet Bench F', unit: 'YF', where: 'Yellow flammables cabinet under the counter on the Bench F side', photo: '1UIKtcAOdVHgAmMowhFkfEK9jZxVmSq7c' },
  { key: 'yellow-cabinet-bench-h', name: 'Yellow Cabinet Bench H', unit: 'YH', where: 'Under the counter on the Bench H side (yellow, single door)', photo: '136BlYeSpAW3JAxipWC3JqF-bNivfwTag' },
  { key: 'extraction-hood', name: 'Extraction Hood', unit: 'XH', where: 'Inside the second fume hood, on the work surface', photo: '1U-GoyyVpoxwDDVkNu-0-RIFW22cz1qnv' },
  { key: 'hood-corrosives-2', name: 'Extraction Hood Corrosives 2', unit: 'C2', where: 'Cabinet 2, left side under the second fume hood (white, “Corrosives”)', photo: '1A547M3ak-0Mvu7w5aWqqwH1mqLP-f-Dk' },
  { key: 'hood-corrosives-3', name: 'Extraction Hood Corrosives 3', unit: 'C3', where: 'Cabinet 3, left side under the fume hood next to the laser cutter (white, “Corrosives”)', photo: '1nhkNQnIuPtl5mYq4SMIr20dPCVfYLGS9' },
  { key: 'freezer', name: 'Freezer', unit: 'FZ', where: 'Top −20 °C freezer compartment of the white Kenmore fridge labelled “General (chemical)” on the back wall, the 4th fridge to the left of the Big Yellow Cabinet', photo: '1M1CtUe44EM1lKuzwKoP_LX7VzOddXG3B' },
  { key: 'hood-flammables', name: 'Extraction Hood Flamables', unit: 'XF', where: 'Cabinet 1, right side under the same fume hood (white, “Flammable”)', photo: '12QjALvx7IgyIjmbdNLKS9EPmTLmrYBB3' },
];

/* What the lab photos show at each aisle: the label on the pillar shelf, the equipment on the counter and the drawer labels. */
export const BENCH_INFO = {
  A: { equipment: ['Vortex mixer', 'Dry bath incubator (Boekel)', 'Thermal shaker (Lab-Line)'], drawers: ['5 mL microtubes', 'Falcon tubes 15 mL / 50 mL'], below: ['Purple nitrile gloves (Halyard)'] },
  B: { shelf: 'Glassware, gloves, masks', equipment: ['Benchtop centrifuge (Thermo)', 'Freeze dryer (lyophilizer) with vacuum pump', 'Lab oven (do not take out the thermometer)', 'Power supply', 'Wall cabinet'], drawers: ['Autoclave supplies', 'Serological pipettes'], below: ['Pipette tip boxes'] },
  C: { shelf: 'Parafilm & Eppendorfs', equipment: ['Microcentrifuge (Sorvall Legend Micro)', 'Vacuum desiccator', 'Gas cylinder', 'Paper towel dispenser'], drawers: ['Parafilm', 'Eppendorfs'] },
  D: { shelf: 'Needles & syringes', equipment: ['Plasma cleaner (Harrick)','Vacuum pump'], drawers: ['Micropipettes','Tips'], below: ['Transfer pipettes 5.5 mL'] },
  E: { shelf: 'Micropipette tips', equipment: ['Universal testing machine (Instron) with computer'], drawers: ['Vials'], below: ['Cryotube vials (Nunc)'] },
  F: { shelf: 'Petri dishes & weigh plates', equipment: ['Mini incubator (VWR)', 'Vacuum oven (Fisher Isotemp 280A)', 'Mini centrifuge'], drawers: ['Small glassware', 'Kimwipes'] },
  G: { equipment: ['Analytical balance (clean after use)', 'Spin coater', 'Paper towel dispenser'], drawers: ['Stuff for pipettor', 'Stericups'], below: ['Yellow flammables cabinet'] },
};
export const benchWords = L => { const b = BENCH_INFO[L]; return b ? [b.shelf, ...(b.drawers || []), ...(b.below || [])].filter(Boolean) : []; };

export const SUPPLIES = {
  A: ['Gloves', 'Parafilm', 'Falcon tubes', 'T75 / T175 flasks'],
  B: ['Tips', 'Aluminum foil', 'Serological pipettes', 'T75 / T175 flasks'],
  C: ['Big glassware', 'DPBS', 'Transfer pipettes', 'Autoclave supplies', 'Eppendorf tubes', 'Glassware'],
  D: ['Tips', 'Face masks', 'Vial boxes', 'Big glassware', 'Glassware'],
  E: ['T75 / T175 flasks', 'Tips', 'Cryovials', 'Round tubes'],
  F: ['Tips', 'Pasteur pipettes', 'Kimwipes', 'T75 / T175 flasks'],
  G: ['Bleach, soap', 'Used Stericups', 'Stericups', 'Heat-resistant gloves', 'Glassware'],
  H: ['Glassware', 'Plastic tubing', 'Bleach, soap'],
  I: ['Grids', 'Pipettor wires', 'Pump wires'],
};

export const HZ = ['Hazardous', 'Caution', 'Low'];
export const HV = { Hazardous: 'var(--haz)', Caution: 'var(--cau)', Low: 'var(--low)' };
export const ALERT = /STORAGE PROBLEM|INCOMPATIBLE|EXPIRED|damaged|rusted|WASTE LABEL|Missing proper label|move to a fridge|does not belong|ACID stored|oxidizer stored|unreadable/i;
