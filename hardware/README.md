# Hardware — GrowPilot Grow Box Controller

| Directory | Contents |
| --- | --- |
| `schematics/` | Electrical schematics (KiCad 8): **PCB Rev 1.0** — [`growbox.kicad_pro`](schematics/growbox.kicad_pro) / [`growbox.kicad_sch`](schematics/growbox.kicad_sch); **Perfboard Rev 1.0-PB (all THT)** — [`growbox-perfboard.kicad_pro`](schematics/growbox-perfboard.kicad_pro) / [`growbox-perfboard.kicad_sch`](schematics/growbox-perfboard.kicad_sch) |
| `pcb/` | PCB layout (to be generated from the schematic) |
| `bom/` | Bill of Materials — PCB: [`bom.csv`](bom/bom.csv) + [`README.md`](bom/README.md); Perfboard: [`bom-perfboard.csv`](bom/bom-perfboard.csv) |

## Architecture (Rev 1.0)

```mermaid
flowchart LR
    P["Power input<br/>5V (terminal J6 / USB-C J1)"] --> LDO["AMS1117-3.3<br/>3V3 rail"]
    LDO --> MCU["ESP32-WROOM-32E<br/>U1"]
    subgraph Sensors ["Sensor ports (3V3)"]
        S1["J7: I2C<br/>SHT40 + BH1750"]
        S2["U4: DS18B20<br/>air temp (1-Wire)"]
        S3["J8: analog IO34<br/>soil moisture"]
        S4["J9: analog IO35<br/>water level / CO2"]
    end
    MCU --> Sensors
    MCU --> OPT["TLP290-4<br/>opto-isolation"]
    OPT --> MOS["IRLZ44N ×4<br/>low-side switches"]
    OPT --> REL["SRD-05VDC relays ×2<br/>dry contacts"]
    MOS --> ACT["12V loads: pump / fan / grow light"]
    REL --> MAINS["Optional 220V devices<br/>(external wiring only)"]
```

## Fabrication (JLCPCB-ready)

- **Format:** KiCad 8 project ([`growbox.kicad_pro`](schematics/growbox.kicad_pro)); open with KiCad 8+, review the schematic, run *Tools → Update PCB from Schematic*, lay out the PCB, then *File → Fabrication Outputs → Gerbers*.
- **Board spec:** 2-layer, FR4 1.6mm, 1oz copper, HASL(-LF) lead-free finish, green solder mask. All footprints use standard LCSC/JLCPCB-assembleable packages (0603, SOT-23, SOT-223, SOP-16, TO-220, SMA, SOD-123).
- **SMT assembly:** BOM carries LCSC part numbers ([`bom/bom.csv`](bom/bom.csv)) — export via KiCad BOM or use the CSV directly for JLCPCB part assignment.
- **Caution:** No mains voltage on the PCB. 220V devices connect only via relay dry contacts (external wiring).

## Power budget

| Rail | Source | Load |
| --- | --- | --- |
| +5V | J6 terminal / J1 USB-C | AMS1117 input, relays K1–K2 coils |
| +3V3 | AMS1117-3.3 | ESP32 (~80mA peak Wi-Fi), all sensor ports, opto LEDs |

**Note:** the AMS1117-3.3 is limited to ~1A (≈0.8A effective with margin). If all sensors and LEDs draw concurrently, budget stays under 300mA — safe. Relay coils are on the 5V rail, not the 3V3 rail.

## Firmware interface

| Function | ESP32 pin | Net |
| --- | --- | --- |
| I2C SDA / SCL | IO21 / IO22 | J7 (SHT40, BH1750) |
| 1-Wire (DS18B20) | IO4 | U4 / J8 shared |
| Analog soil moisture | IO34 | J8 |
| Analog water/CO2 | IO35 | J9 |
| Actuator channels | IO5, IO12, IO13, IO14 | via R7–R10 → TLP290-4 → Q1–Q4 gates (CH1–CH4) |
| Relay channels | IO25, IO26 | via 2N7002 (Q5–Q8 optional) → K1–K2 |
| Status LED | IO2 | D2 + R3 |
| BOOT / RESET | IO0 / EN | SW2 / SW1 |

## Perfboard prototype (Rev 1.0-PB, all THT)

A second schematic targets a **hand-wired perfboard prototype** — every component is through-hole:

- [`growbox-perfboard.kicad_pro`](schematics/growbox-perfboard.kicad_pro) / [`growbox-perfboard.kicad_sch`](schematics/growbox-perfboard.kicad_sch) (KiCad 8), BOM: [`bom/bom-perfboard.csv`](bom/bom-perfboard.csv).

### Differences from the PCB Rev 1.0

| Aspect | PCB Rev 1.0 | Perfboard 1.0-PB |
| --- | --- | --- |
| Core | Bare ESP32-WROOM-32E + AMS1117 + caps + EN/BOOT buttons + USB-C | **ESP32 DevKitC 38-pin** (onboard regulator, USB, buttons) |
| Power | 5V → AMS1117 → 3V3 on-board | 5V PSU → **VIN/5V pin** of DevKit; 3V3 for sensors from **DevKit 3V3 pin** |
| Opto | TLP290-4 (SOP-16, 4-ch SMD) | **4× PC817** (DIP-4) |
| Passives | 0603/0805 SMD | **Axial THT** (1/4W resistors, DO-41 diodes) |
| Flyback | SS34 (SMA) | **1N5819** (loads) / **1N4007** (relay coils), DO-41 |
| Relay drive | Direct | BC337 (TO-92) via 1k base resistor |

### Perfboard pin map (unchanged logic)

| Function | DevKit pin |
| --- | --- |
| I2C SDA / SCL | IO21 / IO22 (J6 header: SHT40 + BH1750) |
| 1-Wire (DS18B20 U6) | IO4 |
| Analog soil moisture | IO34 (J7) |
| Analog water/CO₂ | IO35 (J8) |
| MOSFET channels CH1–CH4 | IO12, IO13, IO14, IO27 → 330R → PC817 → IRLZ44N gates (10k pull-downs) |
| Relay channels | IO25, IO26 → 1k → BC337 → SRD-05VDC coils (1N4007 flyback) |
| Power in | VIN/5V ← J1 terminal (external 5V PSU); GND common |

**Perfboard safety:** same rules as the PCB — no mains on the board, relay contacts go only to screw terminals J4/J5 for external 220V wiring; gate pull-downs keep loads off during boot/flashing.

See the schematic notes in [`growbox.kicad_sch`](schematics/growbox.kicad_sch) and the detailed BOM in [`bom/README.md`](bom/README.md).
