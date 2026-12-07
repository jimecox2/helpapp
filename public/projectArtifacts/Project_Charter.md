# Project Charter — Example

**Project Name:** Community A, Last Mile Wireless System
**Document Type:** Project Charter
**Sponsoring Department:** Sales and Marketing
**Executive Sponsor:** Julia Finance
**Project Manager:** Joe TB
**Written By:** Tariq Mesh
**Version:** Rev 0 — July 15, 2026
**Reference:** B-CHTR-002
**Related documents:** TBD

---

## Background Info

This charter authorizes the Project Manager to plan, engineer, procure, install and commission a fixed-wireless "last mile" broadband distribution system serving **Community A. It defines the project's objectives, scope, budget, schedule, organization and risks at a level sufficient for the sponsor to approve the
engagement to mobilize engineering and procurement. On approval, this charter
is the reference document for all subsequent design, contracting and change-control activity.

## Problem Opportunity

Community A in the Artic is underserved by affordable high-speed internet;
existing connectivity is limited to legacy satellite feeds shared across a community. This is squarely
within the organisations mission: *"to supply complete or partial wireless internet access solutions...
we will engineer, manufacture, procure, install and commission these systems with proven
experience"* using low-cost, universally accepted technology.

## Objectives and Scope

### Objectives

1. Design, supply, install and commission a last-mile network capable of serving an initial **50 subscribers** across the three communities.
2. Complete engineering through commissioning within the timeframe below
3. Hand over a fully tested, documented network with trained local personnel and **two months of
   included remote/telephone support**, per the Scope of Supply.
4. Achieve subscriber connectivity and bandwidth-control performance consistent with the
   Equipment Description.

### In Scope (Work Packages)


| Work Package                 | Summary                                                                                                                                                                |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Engineering & Admin          | Site study & conceptual design, layout drawing & BOM, network design & configuration drawings, technical/training manual, procurement, project management/coordination |
| Base Station                 | Access point & cabinet, 2 radio cards, 2 antenna/amplifier chains, cabling & connectors, lightning/power protection                                                    |
| Wired Network                | Bandwidth control gateway (hardware & software), main hub/switch, configuration, power protection                                                                      |
| Premise Equipment            | 50 modem/radio units, 50 patch antennas, RF and Ethernet cabling per subscriber                                                                                        |
| Installation & Commissioning | On-the-ground and installed on-site testing, safety climbing equipment, installation tools                                                                             |
| Training                     | Training manual and a one-time 4-hour on-site training course for local personnel                                                                                      |
| Support                      | 24/7 technical support with two months of remote administration/telephone support included                                                                             |

## Scope Commentary

### Out of Scope (Exclusions)

Per the Scope of Supply Summary, the following are explicitly **excluded** from this project and
remain the customer's responsibility unless separately contracted:

- Network Interface Cards (NIC) — available at $75/unit installed if needed
- A full tower or mast structure — Company B supplies a **bracket only** to mount antennas to an
  existing mast (rooftop or 60-ft ground tower can be quoted separately)
- Special ladders, cranes and safety equipment beyond standard climbing gear
- Climate-controlled equipment rooms and power source
- ISP services (email, web, messaging) — available at $10/month/customer
- Client VPN / secure transfer configuration and data encryption
- Spare parts inventory (recommended, not included)
- Emergency backup power for the base station and bandwidth control unit
- Firewalls (customer responsibility)
- Traffic/usage data collection
- Full network redundancy (not designed into this system)
- The RADIUS/Active Directory "Advanced Option" bandwidth-control integration described in the
  Equipment Description — this project delivers the **base** MAC-authentication/BCG model only

## Workpackage Budget



| Work Package                                    |    Our Cost | Customer Price |      Profit |
| ----------------------------------------------- | ----------: | -------------: | ----------: |
| Engineering & Admin                             |     $13,000 |        $16,900 |      $3,900 |
| Base Station                                    |     $11,630 |        $15,119 |      $3,489 |
| Wired Network                                   |     $11,250 |        $14,625 |      $3,375 |
| Premise Equipment (x50)                         |     $27,650 |        $35,945 |      $8,295 |
| Installation & Commissioning (supporting items) |        $400 |           $520 |        $120 |
| Training                                        |        $200 |           $260 |         $60 |
| Support (2-month included period)               |      $1,300 |         $1,690 |        $390 |
| **Total**                                       | **$65,430** |    **$85,059** | **$19,629** |


## Stakeholder Description


| Stakeholder                                                       | Role                          | Interest                                                                                   |
| ----------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------ |
| Community/ISP Sponsor (Company A, for Community A, B & C)         | Project Sponsor / Customer    | Owns and operates the resulting network; funds the project                                 |
| Person A — President & CFO, Company B                            | Executive Sponsor (Company B) | Commercial approval, contract, funding of Company B resources                              |
| Person B — President, Engineering & Manufacturing, Company B     | Engineering Sponsor           | Technical design authority, equipment sourcing                                             |
| Company B Project Manager                                         | Project Manager               | Day-to-day delivery, schedule, budget, risk, stakeholder communication                     |
| Company B Engineering Team                                        | Delivery                      | Site study, network design, drawings, technical manual                                     |
| Company B Installation/Commissioning Crew                         | Delivery                      | Base station, wired network and premise installation; on-site testing                      |
| Local Community Personnel                                         | End Users / Trainee(s)        | Receive service; local technician trained to administer the network                        |
| Subscribers (up to 50 initial)                                    | End Users                     | Broadband service quality and reliability                                                  |
| Satellite Backhaul Provider (existing, per Equipment Description) | External Dependency           | Provides the internet feed the wireless network distributes — outside Company B's control |

## Schedule Commentary

Derived from the WBS standard delivery spans, sequenced for a remote northern deployment across
three communities (fly-in logistics and weather windows add buffer beyond the raw WBS figures;
this is a planning-level schedule, not a committed date range).


| Phase                                           | Key Activities                                                                                   | Planning Duration                                                                                       |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| 1. Engineering & Design                         | Site visit, site study, layout/BOM, network design, technical manual, PM/procurement kickoff     | ~2–3 weeks (incl. travel to sites)                                                                     |
| 2. Procurement & Vendor Lead Time               | Order base station, wired network and CPE hardware/software (longest single lead item: 21 days)  | ~4–5 weeks (incl. freight buffer to fly-in communities), run largely in parallel with late engineering |
| 3. Installation — Base Station & Wired Network | Mount bracket/antennas, install AP/amplifier/BCG hardware, cable, power protection, startup/test | ~1 week per community                                                                                   |
| 4. Installation — Premise Equipment (x50)      | Install & configure 50 subscriber modems/antennas (crew-based: ~2-person crew, ~5 installs/day)  | ~2 weeks across the three communities                                                                   |
| 5. Commissioning & Batch Testing                | On-the-ground and installed on-site testing, bandwidth-control verification                      | ~1 week                                                                                                 |
| 6. Training & Handover                          | 4-hour on-site training course, documentation handover, support activation                       | 1 day + ongoing 2-month included support                                                                |
| **Total (planning estimate)**                   |                                                                                                  | **~12–14 weeks, engineering start to handover**                                                        |


## Constraints and Assumptions

### Assumptions

- The New satellite feed and router backhaul already exists at the community and is supplied and
  maintained outside this project.
- An existing mast, tower, water tower or rooftop is available at each base station location for bracket-mounting the antennas; no new tower/mast structure is required.
- Labor is costed at Company B's standard internal rate of $400/day ($50/hr).
- Community sites are accessible for freight and personnel within the assumed procurement and installation windows (fly-in access, no extended weather closures).

### Constraints

- All three communities are fly-in/remote northern locations — freight, travel and weather
  windows materially affect schedule and are less predictable than a road-accessible site.
- base station failure affects all subscribers on that link.

## Risk Register
see Risk Register — Community A, Last Mile Wireless System.md

## Success Criteria

- All 50 initial subscriber connections installed, configured and verified against the base
  station within the commissioning phase.
- Bandwidth control gateway enforcing the designed speed tiers (50k/100k/150k) with MAC-based
  authentication functioning at the access point.
- Network, software and vendor documentation delivered in the technical manual; local personnel


## Decisions Required

Approval of this charter by:


| Name                                     | Role                                              | Signature | Date |
| ---------------------------------------- | ------------------------------------------------- | --------- | ---- |
| Person A                                 | President & CFO, Company A                        |           |      |
| Person B                                 | President, Engineering & Manufacturing, Company B |           |      |
| _[Community/ISP Sponsor representative]_ | Project Sponsor                                   |           |      |

---

*Prepared by Company B — turnkey wireless internet solutions. Figures and schedule are
illustrative mock planning estimates based on `Cost_Estimate_Schedule.csv` and the Scope of
Supply Summary; validate against current vendor quotes, labor rates and site conditions before
use in a firm customer commitment.*
