# Changelog

## 0.1.8

- Bump version to pure numeric SemVer (`0.1.8`) so Home Assistant Supervisor detects the update cleanly.
- Map exact `PA0F_F` control-panel labels:
  - Programs: `Cotton Wash`, `Stain Care`, `Allergy Care`, `Extra Rinse`, `Eco Cotton`, `Quick Wash`, `Delicates`, `Towels`, `Duvet`, `Quiet Wash`, `Download Cycle`.
  - Spin speeds: `No spin`, `Low`, `Mid`, `High`, `Ultra`, `Air Dry`.
  - Wash duration mapped from raw index `0–10` to exact panel minutes (`0, 3, 6, 10, 12, 14, 17, 19, 21, 23, 25 min`).
- Decode live Start (`0x03` → `Detecting`) and Pause (`0x02` → `Paused`) status transitions (`buf[19]` tracks previous state `preState`).

## 0.1.7-pa0f.1

- Initial custom Home Assistant add-on build pinned to `anszom/rethink` commit `188822c373ba319789416618ec2be0c0adba0203`.
- Added local ThinQ1 `PA0F_F` driver for the LG 14kg Smart Drum top-load washer.
