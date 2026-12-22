# Claude Code prompt: expand the NCLEX section

## Prompt

You are Claude Code working in my MNU study hub. Pull the mnu-study-hub branch before you start. ThinkRN is scrapped, so ignore the ThinkRN instructions in CLAUDE.md and AGENTS.md and replace them with a short description of the MNU hub.

Expand the NCLEX section of the GitHub repository uyhlop/mnu-study-hub until every topic below has original questions. Read docs/NCLEX.md first and follow its content workflow and review gates. Work on the mnu-study-hub branch and do not push to main without Ray's approval.

1. Write every question fresh. Never copy or paraphrase UWorld or other commercial banks, or recalled exam items. UWorld is only a model for how the study experience works.
2. Use free primary sources such as CDC, MedlinePlus, AHRQ and NIMH for facts, record the exact link and check date, and check the license before reusing any text.
3. Mix the question formats the app already supports, include case studies, and explain every answer choice.
4. The repository is public, so keep unreviewed drafts and answer keys outside it.
5. Publish only after a qualified clinician and a second editor sign off. AI drafting is not approval.
6. Go in batches, highest weighted area first, and report counts per topic after each batch. Every topic needs at least 10 questions. I want as many questions as possible, so there is no cap. After the targets below are met, keep generating in the same proportions for as long as new questions test something new and pass the checks. Drop near duplicates.
7. Then add adaptive testing, a calculator and a lab values reference. Do not show a readiness score unless it has been validated.

## Topics

Source: NCSBN 2026 NCLEX-RN Test Plan, https://www.nclex.com/files/2026_rn_test-plan.pdf. The targets total 2,000 questions. That is the first milestone, not a limit.

### Management of Care, 18% of the exam, target 360 questions

- [ ] Advance Directives/Self-Determination/Life Planning
- [ ] Advocacy
- [ ] Assignment, Delegation and Supervision
- [ ] Case Management
- [ ] Client Rights
- [ ] Collaboration with Multidisciplinary Team
- [ ] Concepts of Management
- [ ] Confidentiality/Information Security
- [ ] Continuity of Care
- [ ] Establishing Priorities
- [ ] Ethical Practice
- [ ] Informed Consent
- [ ] Information Technology
- [ ] Legal Rights and Responsibilities
- [ ] Performance Improvement (Quality Improvement)
- [ ] Referrals

### Safety and Infection Prevention and Control, 13% of the exam, target 260 questions

- [ ] Accident/Error/Injury Prevention
- [ ] Emergency Response Plan
- [ ] Ergonomic Principles
- [ ] Handling Hazardous and Infectious Materials
- [ ] Home Safety
- [ ] Reporting of Incident/Event/Irregular Occurrence/Variance
- [ ] Safe Use of Equipment
- [ ] Security Plan
- [ ] Standard Precautions/Transmission-Based Precautions/Surgical Asepsis
- [ ] Use of Restraints/Safety Devices

### Health Promotion and Maintenance, 9% of the exam, target 180 questions

- [ ] Aging Process
- [ ] Ante-/Intra-/Postpartum and Newborn Care
- [ ] Developmental Stages and Transitions
- [ ] Health Promotion/Disease Prevention
- [ ] Health Screening
- [ ] High-Risk Behaviors
- [ ] Lifestyle Choices
- [ ] Self-Care
- [ ] Techniques of Physical Assessment

### Psychosocial Integrity, 9% of the exam, target 180 questions

- [ ] Abuse or Neglect
- [ ] Behavioral Interventions
- [ ] Chemical and Other Dependencies/Substance Use Disorder
- [ ] Coping Mechanisms
- [ ] Crisis Intervention
- [ ] Cultural Awareness/Cultural Influences on Health
- [ ] End-of-Life Care
- [ ] Family Dynamics
- [ ] Grief and Loss
- [ ] Mental Health Concepts
- [ ] Religious and Spiritual Influences on Health
- [ ] Sensory/Perceptual Alterations
- [ ] Stress Management
- [ ] Support Systems
- [ ] Therapeutic Communication
- [ ] Therapeutic Environment

### Basic Care and Comfort, 9% of the exam, target 180 questions

- [ ] Assistive Devices
- [ ] Elimination
- [ ] Mobility/Immobility
- [ ] Nonpharmacological Comfort Interventions
- [ ] Nutrition and Oral Hydration
- [ ] Personal Hygiene
- [ ] Rest and Sleep

### Pharmacological and Parenteral Therapies, 16% of the exam, target 320 questions

- [ ] Adverse Effects/Contraindications/Side Effects/Interactions
- [ ] Blood and Blood Products
- [ ] Central Venous Access Devices
- [ ] Dosage Calculations
- [ ] Expected Actions/Outcomes
- [ ] Medication Administration
- [ ] Parenteral/Intravenous Therapies
- [ ] Pharmacological Pain Management
- [ ] Total Parenteral Nutrition

### Reduction of Risk Potential, 12% of the exam, target 240 questions

- [ ] Changes/Abnormalities in Vital Signs
- [ ] Diagnostic Tests
- [ ] Laboratory Values
- [ ] Potential for Alterations in Body Systems
- [ ] Potential for Complications of Diagnostic Tests/Treatments/Procedures
- [ ] Potential for Complications from Surgical Procedures and Health Alterations
- [ ] System-Specific Assessments
- [ ] Therapeutic Procedures

### Physiological Adaptation, 14% of the exam, target 280 questions

- [ ] Alterations in Body Systems
- [ ] Fluid and Electrolyte Imbalances
- [ ] Hemodynamics
- [ ] Illness Management
- [ ] Medical Emergencies
- [ ] Pathophysiology
- [ ] Unexpected Response to Therapies

## Progress

Released drafts are in content/nclex/unreviewed.json. New drafts and review notes stay outside this public repository. A topic is ticked only when it has at least 10 signed-off questions.

| Batch | Date | Area | Drafted | Signed off |
| --- | --- | --- | --- | --- |
| 1 | 2026-12-21 | Management of Care | 174 of 360, including 2 case studies | 0 |
| 2 | 2026-12-21 | Management of Care | 361 of 360, including 3 case studies | 0 |
| 3 | 2026-12-21 | Pharmacological and Parenteral Therapies | 323 of 320, including 4 case studies | 0 |
| 4 | 2026-12-21 | Physiological Adaptation | 280 of 280, including 5 case studies | 0 |
| 5 | 2026-12-21 | Safety and Infection Control | 260 of 260, including 4 case studies | 0 |
| 6 | 2026-12-22 | Reduction of Risk Potential | 240 of 240, including 4 case studies | 0 |
| 7 | 2026-12-22 | Health Promotion and Maintenance | 185 of 180, including 3 case studies | 0 |
| 8 | 2026-12-22 | Psychosocial Integrity | 180 of 180, including 4 case studies | 0 |
| 9 | 2026-12-22 | Basic Care and Comfort | 181 of 180, including 4 case studies | 0 |
| 10 | 2026-12-22 | All eight areas | 101 new, for 2,111 in total | 0 |
| 11 | 2026-12-22 | Psychosocial Integrity | 71 new, for 2,182 in total, including 2 new case studies | 0 |
| 12 | 2026-12-22 | All areas except Psychosocial Integrity | 121 new, for 2,303 in total, including 2 new case studies | 0 |
| 13 | 2026-12-22 | All eight areas | 144 new, for 2,447 in total, including 3 new case studies | 0 |
| 14 | 2026-12-22 | All areas except Psychosocial Integrity | 95 new, for 2,541 in total, including 1 new case study | 0 |
| 15 | 2026-12-22 | All areas except Psychosocial Integrity | 136 new, for 2,677 in total, including 3 new case studies | 0 |
| 16 | 2026-12-22 | All areas except Safety and Psychosocial Integrity | 71 new, for 2,748 in total, including 1 new case study | 0 |
| 17 | 2026-12-22 | Health Promotion, Pharmacological and Psychosocial | 41 new and 20 repeats removed, for 2,769 in total, including 1 new case study | 0 |
| 18 | 2026-12-22 | Physiological Adaptation, Health Promotion and Pharmacological | 36 new, for 2,805 in total, including 1 new case study | 0 |

Drafted counts are running totals. Batch 18 brought the draft bank to 2,805 questions with 45 case studies: Management 446, Safety 308, Health 282, Psychosocial 316, Basic Care 230, Pharmacological 489, Risk 309 and Adaptation 425. Every topic has at least 18. No draft has had clinical or editorial review. On 2026-12-22 Ray chose to release the drafts on the site as AI-written and not reviewed, which replaces rules 4 and 5 in the prompt above for these drafts. The last column counts signed-off questions.
