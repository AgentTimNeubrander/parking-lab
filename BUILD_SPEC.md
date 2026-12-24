# Parking Lab — first-release build specification

Design review draft · 24 December 2026

Build a polished, browser-first, offline-playable, stylized 3D parking game. Its purpose is to develop an intuitive understanding of vehicle geometry, space selection, steering, reversing, and safe interaction with other road users through enjoyable play. The first release should be a complete product delivered in one coordinated development effort, with verification and iteration inside that effort before release.

This document records the product decisions made with the owner. Exact scoring constants, level layouts, vehicle tuning, and content names below are proposed defaults for review and playtesting. No game implementation or real-world training efficacy has been verified yet. The earlier chat, “Parking Lab Applicaiton,” exposed only its closing implementation discussion; its referenced version-two specification was not available. This specification is based on the current design conversation.

## 1. Player experience and product scope

The primary learner drives confidently on roads but is still developing intuition for choosing and approaching parking spaces. Bird’s-eye visibility and visible wheel positions should make the car’s motion understandable; constrained views should let the player practice applying that understanding.

The complete first release includes:

- Three campaigns containing exactly 3, 7, and 12 authored stages, all available for practice immediately.
- Full campaign runs, three difficulties, three prestige levels following a base tier, repeatable ascension, scores, and randomized between-stage cards.
- A garage, varied ordinary and specialty vehicles, scenario-specific vehicle bonuses, and repair-cost-sensitive score deductions.
- Top-down, third-person, and first-person views; real scene-rendered mirrors and backup cameras; optional wheel visibility and predictive paths.
- Keyboard/mouse, Xbox-style controller, and iPad touch controls.
- Moving drivers, pedestrians, parking-space occupancy changes, and readable opportunities to wait or avoid a conflict.
- Day/night, rain, fog, snow, ice, slopes, and a hurricane-inspired extreme-storm scenario.
- A simple lab and basic scene editor, import/export, and an independently implementable scenario/campaign format.
- Local progress, resumable runs, progress backup/restore, offline browser use, and a self-contained downloadable desktop distribution.

No account, server inference, online leaderboard, or live network dependency is needed to play. A future AI authors content using the file format; AI is not required at game runtime. Game completion is not a driving qualification.

## 2. Main flow

Home offers Continue, Campaigns, Lab, Garage, Import/Export, and Settings. A first visit gently suggests Around the Block on Relaxed, with all other content visibly available. Explain only the next useful control. Avoid a compulsory classroom, long onboarding, or locked campaign map.

Campaign selection shows stage checklist, personal bests by difficulty and progression tier, current prestige/ascension, and remaining completion requirements. Players can start a full run or jump to any stage for practice. Practice does not grant campaign-run completion credit.

A run consists of stage briefing, play, a concise results breakdown, then three card choices before the next stage. There is no card draw after the final stage. Results emphasize completed tasks and a few understandable driving events; no A+/star ladder is required. A stage can take 10–15 seconds when clear, or several minutes when searching a crowded lot. No minimum completion time is imposed.

Garage access is always visible. Proposed default: campaign vehicle changes happen before a stage or at a between-stage stop, so switching cannot teleport the player out of a maneuver. Lab changes reset the scene safely. A vehicle-change card can replace the next stage’s default/bonus offering but never removes access to the full garage.

## 3. Campaigns and 22 stage briefs

These are authored briefs, not completed playable layouts. Each needs a verified layout, observable objective, clearance checks, and a reproducible NPC schedule. Every stage is playable on all difficulties. Base-tier environmental identity remains recognizable; difficulty and prestige adjust information, tolerances, and traffic within fair limits.

### Around the Block — 3 stages

Default: silver midsize sedan inspired by the family’s Toyota Camry.

1. **Home Sweet Driveway.** Enter an open driveway and stop inside the space. Introduce steering, braking, gear selection, and finishing a park unobtrusively. Clear attempts can take seconds.
2. **Pick Your Spot.** Choose between several bays with different approach angles and obstructions. More than one safe solution is accepted; choosing a roomy, suitable space matters.
3. **Between Two Expensive Things.** Parallel park between stationary cars on a quiet street. Introduce rear-wheel tracking and front-body swing; corrections are welcome.

### Everyday Errands — 7 stages

Default: dark green three-row SUV inspired by the family’s Hyundai Palisade.

1. **Just One Quick Errand.** Enter an angled bay from the correct approach and park neatly.
2. **Back It Up.** Reverse into a perpendicular bay with an opportunity to set up a wide, clear approach.
3. **Cart Before the Car.** Pause for a crossing shopper pushing a cart, then maneuver around a stationary cart obstruction.
4. **The Other Reverse Gear.** Back out of a bay while a driver opposite begins to reverse. Observe the conflict, stop, and let it resolve before exiting.
5. **School-Run Shuffle.** Choose and enter a space amid predictable pickup activity and pedestrians. No untelegraphed pedestrian spawn beside the car.
6. **Rain Check.** Park at dusk in heavy rain, with useful mirrors/camera but reduced scene visibility and suitably cautious speeds.
7. **One Last Stop.** Find a suitable opening in a busy lot, park, then depart safely. An initially tempting opening can be unsuitable for the player’s vehicle.

### Parking Adventure — 12 stages

Default: long-wheelbase pickup. Every default layout must actually admit this vehicle; unsuitable decoy bays are allowed.

1. **Big Truck, Small Favor.** Establish the pickup’s larger swept path in a forgiving delivery area.
2. **The Last Spot.** Inspect several tight options and select a space with sufficient room and a feasible approach.
3. **Costco Parking Lot Survival.** Circulate through a crowded warehouse-store lot. A sports car vacates a space too small for the truck; keep looking, yield to shoppers, and use a later suitable opening. Traffic guarantees eventual progress.
4. **Parallel Universe.** Parallel park in a longer, constrained street pocket; manage front swing and rear clearance.
5. **Mind the Pillar.** Back into a garage bay beside a structural column, using mirrors and the vehicle’s camera.
6. **Uphill Battle.** Park on a modest incline; manage creep, rollback where modeled, and secure the stopped vehicle.
7. **Midnight Snack Run.** Navigate a dim but readable lot with headlights, reflective markings, and a pedestrian crossing.
8. **Foggy Bottom Lot.** Select a cautious pace and inspect an obscured aisle before maneuvering.
9. **Snow Place Like Home.** Maneuver on packed snow with reduced traction and partially obscured bay markings.
10. **Ice to Meet You.** Encounter an explicitly authored icy patch with room to stop and recover; low speed and anticipation matter.
11. **Everybody’s Leaving.** Several cars depart while the player seeks or exits a space. Resolve changing priority without squeezing through moving conflicts.
12. **Hurricane? I Hardly Parked Her.** A hurricane-inspired closed-course storm challenge with rain, gusts, and debris. Reach a designated sheltered parking area. No floodwater driving. It is a playful extreme-condition challenge, not hurricane-driving instruction.

Weather and NPC variants must preserve the main stage objective. Imported campaigns may define other lengths and sequences.

## 4. Difficulties, assistance, and failures

**Relaxed:** All views and learning overlays available; progressive hints can offer help after a struggle. No run-ending damage or safety failures. Pedestrians evade, react with text/animation, and if needed the game pauses the imminent incident and offers a safe stage retry. Contact has little or no scoring impact by default. Never trap the player behind an unavoidable hazard.

**Standard:** Views remain available; optional hints are less frequent. Physical damage and safety violations can require a stage restart; a non-drivable vehicle or severe pedestrian/vehicle incident can end a run. Exact severity thresholds are tuning values. Small scrapes deduct points but do not automatically trigger a restart.

**Expert:** First-person driving, head turns, actual mirrors, and vehicle-equipped backup camera. No external chase/overhead view, x-ray body, full projected swept path, or coaching during a scored stage. Ordinary backup-camera guidelines and fitted parking sensors remain allowed. Unsafe moving conflicts and serious near misses deduct points. Serious collisions or pedestrian contact cause a brief non-graphic failure scene and run restart. Lesser physical damage can restart the stage.

Proximity scoring is context-aware: slowly positioning beside a curb is not the same as crossing a moving pedestrian’s path. Difficulty does not secretly change a given car’s underlying physics. Prestige adds bounded challenge only to Standard and Expert. Relaxed’s environment and difficulty do not escalate with prestige.

Assistance adapts to observed progress, failed approaches, collisions, and prolonged indecision. Quietly omit instructions when the player is proficient. Do not silently change selected difficulty, traffic, friction, or scoring. Safe waiting is not evidence of failure. Proposed hint escalation: brief contextual cue, then optional visual explanation, then optional demonstration followed by a fresh player attempt. No rewind or automatic completion. Players may turn coaching off at any difficulty.

Standard/Expert results and progression record the selected difficulty and allowed aids. Changing difficulty or enabling disallowed Expert aids converts the current attempt to practice, with a clear notice before changing. Ordinary accessibility settings never incur a score penalty.

## 5. Garage and vehicle bonus selection

All vehicles are available from the garage, including during Expert campaign preparation. Any valid full run counts toward progression regardless of selected vehicle. This implements the owner’s latest change from a hard Expert vehicle lock to a score incentive.

Every campaign run generates five distinct offered vehicles: its designated default, a sedan alternative, a midsize SUV alternative, a large-truck alternative, and one random specialty. If the default duplicates a named alternative, use a different model in that class. The specialty is drawn once for the run and saved, not rerolled on reload.

Relaxed and Standard award campaign vehicle bonuses for any of those five. Expert bonus eligibility follows this ladder:

- Base: designated default only.
- Prestige 1: default plus sedan alternative.
- Prestige 2: default plus sedan and midsize SUV alternatives.
- Prestige 3: all five.

Other garage choices remain playable and earn ordinary points. Show the five offerings, the currently bonus-eligible subset, and the exact expected vehicle bonus before starting. Vehicle bonuses correlate to demonstrated scenario difficulty: footprint, wheelbase/turning envelope, visibility, and usable clearance. Purchase/repair price is a separate characteristic. A truck in an open driveway need not earn the same bonus as in a narrow garage. Authors cannot make large vehicles eligible for impossible spaces.

Initial proposed garage: family-style sedan and three-row SUV; economy hatchback; alternate sedan; compact and midsize SUVs; minivan; short and long pickups; delivery van; sports coupe; mid-engine supercar; microcar; boxy off-roader; angular electric pickup; limousine; luxury SUV. Use original stylized models with recognizable vehicle classes. Exact family model years and factory dimensions are not yet supplied, so do not advertise exact replicas or calibrations.

Vehicle data separates overall dimensions, wheelbase, track, axle positions/overhangs, maximum steering angle, steering response, turning envelope, acceleration/braking/creep behavior, mass and traction parameters, cabin viewpoints, mirror/camera positions, and repair-cost rating. A longer wheelbase and longer overhang must have their appropriate distinct effects.

## 6. Prestige and ascension

Each campaign, including an imported campaign, owns its own state: ascension count, prestige tier (0–3), and completed-difficulty flags for the current tier.

Complete full runs on Relaxed, Standard, and Expert at tier 0, in any order, to qualify for Prestige 1. Repeat all three at tier 1 for Prestige 2, and tier 2 for Prestige 3. Complete all three at tier 3 to ascend. One full ascension cycle therefore requires 12 qualifying campaign completions.

Advancement is explicitly confirmed on a celebration screen so players can finish playing a tier before moving on. Advancing prestige clears the three difficulty-completion flags. Ascending increments the small score multiplier, returns prestige to 0, clears the flags and active run/card state, and resets Expert bonus eligibility to its default vehicle. No vehicle unlock, resource, card, or other gameplay benefit survives ascension. Historical scores and completion records can remain visible without conferring benefits. Everything remains accessible for practice.

Proposed ascension score factor: 1 + 0.02 × ascensions. This is a balance default, not an agreed exact percentage. Prestige also has a small displayed score factor and bounded authored challenge increments. Ascension itself adds no new difficulty beyond the reset prestige cycle.

## 7. Score, damage cost, and fair incentives

Most points come from completing the stage. Additional bounded points recognize appropriate yielding, suitable space selection, safe pacing, and final positioning. Normal forward/reverse corrections do not lose points. Fast completion alone does not lose points; unsafe speed in the actual visibility/conflict situation does. Patience points require a real traffic event and can be earned only once per event; idle waiting is not farmable.

Display a short breakdown: completion, safe decisions, final position, incident deductions, vehicle bonus, difficulty/prestige/ascension factors, and final score. Store the component ledger so results are explainable.

Proposed starting formula:

`stageScore = round(max(0, completion + safety + placement - damagePenalty - violationPenalty) × vehicleFactor × difficultyFactor × prestigeFactor × ascensionFactor × conditionFactor)`

Suggested tuning: completion 1,000; safety up to 250; placement up to 100; eligible vehicle factor 1.05–1.30 (otherwise 1.00); difficulty factors 1.00/1.15/1.30; prestige factor 1 + 0.05 × tier. Condition factor is bounded at 1.50 and reflects actual authored/card difficulty. These numbers must be tuned through playtesting, not treated as user-approved constants. No multiplier can turn a negative result positive; a failed attempt cannot bank completion rewards.

Damage points scale by a visible fictional repair-cost rating, proposed 0.75–3.00 times a severity-based deduction. An expensive vehicle incurs a larger score loss for equivalent damage. Repair expense affects score only. Physical condition and safety severity determine restart/run failure; a supercar’s cosmetic scrape does not become mechanically catastrophic because it is expensive.

Debounce continuous contacts into incidents. Prevent repeated reward farming, restarting to duplicate banked points, card-draw resets on reload, and vehicle swaps that retain an earlier vehicle’s bonus. Score components are committed once when a stage succeeds. Proposed stage-retry policy: preserve a capped incident penalty until that stage is passed; Relaxed may waive it. A full run restart clears that run’s score and resets its card resources.

## 8. Between-stage cards

At each stage transition, offer three distinct choices. Each offered slot independently chooses its category: 25% beneficial, 50% trade-off, 25% added challenge. All three can be challenging. Choose a compatible card within that category; resample within the category if needed. Maintain a valid fallback in every category so compatibility filtering does not silently change the odds.

Cards show a plain-language effect, duration, and scoring consequence before selection. Supported duration classes: next stage, rest of run, and vehicle replacement. Effects can adjust authored weather/visibility/traffic variants, eligible vehicle offerings, repair score costs, stage-retry resources, or allowed equipment within difficulty restrictions. A challenge offers extra score opportunity. Benefits never include rewind, impossible vehicle abilities, compulsory unsafe behavior, or Expert overhead vision.

Example cards: Borrow the Wagon (change offered vehicle and score potential); Camera Cleaning Kit (restore camera clarity within equipment limits); Rain on the Receipt (rain plus condition bonus); Long Way Around (longer vehicle plus increased vehicle challenge factor); Quiet Hour (fewer NPC conflicts); Fresh Snow (snow conditions plus score opportunity); Courtesy Car (replace next stage’s default with a compatible specialty).

Proposed resource defaults: Relaxed unlimited rerolls/skips; Standard two rerolls and one skip per run; Expert neither. Skipping declines the card, not the stage. Persist draws, choices, resources, seeded variations, and active effects. Do not offer weather or vehicle cards that make the next stage insoluble. Card labels are semantic: a purported benefit must actually help or offer useful choice for that difficulty.

## 9. Driving, controls, and cameras

Use realistic low-speed geometry and coherent collisions. Front and rear wheels trace different paths; the body sweeps outside the wheel tracks; reverse steering behaves correctly. Start with a calibrated low-speed vehicle model, adding validated slip/braking behavior for snow and ice. Do not treat reduced traction as visual effects or identical constant drifting on all wet surfaces.

Proposed keyboard mapping: W accelerator, S brake, A/D progressively rotate steering, a separate Drive/Reverse selector with a stopped/brake interlock, Space parking brake, mouse-look, and rebindable view controls. Automatic-transmission creep supports brake-controlled parking. No automatic transition from braking into reversing. Key-release steering response is a speed-dependent gameplay approximation; avoid instant centering and apply separately tested forward/reverse behavior. A visible wheel-angle indicator supports learning.

Controller uses analog steering and separate accelerator/brake triggers, right-stick look, and explicit gear selection. Touch provides large analog steering/pedal controls, a gear selector, and swipe/look shortcuts. All inputs map to the same simulation actions. Offer an alternate steering response setting for comfort; clearly distinguish control assistance from vehicle physics.

Top-down supports zoom/orbit, wheel visibility, wheel traces, and a clearly distinguished full-body swept envelope. Third-person is readable around obstructions and never hides an imminent collision behind camera geometry. First-person has working left/right/rear mirrors, head turns, and a reverse-only backup screen on equipped vehicles. Backup-camera guidelines represent that camera, not an omniscient overhead view. Exterior views and overlays respect current difficulty.

Pause or safely brake on lost focus, controller disconnection, and application backgrounding. Resume from a paused state with no sudden catch-up simulation. Touch must support simultaneous steering/braking/looking. Essential information must not rely only on color or sound.

Steering and creep references informing the design: [Nexteer return-to-center](https://www.nexteer.com/hydraulic-power-steering/magnasteer-with-torque-overlay/) and [Ford automatic-transmission guidance](https://www.fordservicecontent.com/Ford_Content/vdirsnet/OwnerManual/Home/Content?ProcUid=G2297197&Uid=G2276118&buildType=web&countryCode=USA&div=f&languageCode=EN&userMarket=USA&vCode=&vFilteringEnabled=False&variantid=9406). These do not establish exact Toyota or Hyundai specifications.

## 10. World, weather, and presentation

Stylized 3D with believable proportions, readable markings, distinctive vehicles, modest visual clutter, and humor in names/reactions. Wheels and steering remain visible and useful in learning views. Surface materials, lighting, and weather should support judging space. Use original self-contained assets.

NPCs follow explicit routes and states: approach, yield, wait, park, reverse-out, and leave. They may make authored mistakes such as backing out without noticing the player, but hazards must be visible early enough to permit avoidance. Occupancy changes and deadlock recovery guarantee progress. Difficulty cannot conjure an actor inside a collision envelope.

Rain, fog, snow, ice, darkness, and wind are distinct, bounded parameters. Friction changes must affect braking and lateral behavior coherently. Slopes affect motion and securing the vehicle. Gusts at parking speeds must not toss heavy vehicles around for spectacle. Storm debris layouts remain navigable. Weather cards do not invalidate mission logic.

Audio is optional polish, with separate mute/volume controls and visual equivalents. No soundtrack is required. If original sound effects or speech are added, use the available Sound generation workflow and bundle the resulting assets; do not synthesize them through code as a substitute. Silent play must remain complete.

## 11. Lab, simple editing, and import/export

Lab starts with a small set of obvious choices: scene, vehicle, conditions, and learning aids. Advanced adjustments are tucked behind one expandable panel. Main actions are place/move/rotate obstacles and spaces, set the car’s starting pose, drive, reset, and save/export. Basic wheelbase/length exploration is available with plausible bounds and an updated turning preview. Do not confront first-time players with a full engineering inspector.

Support basic authoring, importing standalone scenarios, importing complete campaigns, and exporting authored content. A detailed route/trigger/campaign editor may be independently built later using CONTENT_FORMAT.md. The game runtime must still support those authored features in its built-in campaigns. The simple editor preserves advanced imported fields it does not expose, and indicates which fields require an advanced editor.

Imports have a preview and validation report with exact field paths; invalid content cannot partly overwrite working content or progress. Unsupported major versions fail clearly. Imported campaigns have independent progression by stable campaign ID and progression revision. Content updates and identity conflicts require an explicit keep/replace/copy choice. Importing content never executes code or fetches remote assets.

## 12. Delivery, storage, and performance

Target devices: ninth-generation iPad using touch; this Mac mini using keyboard/mouse; a powerful laptop with keyboard/mouse or Xbox controller. Exact Mac and laptop specifications and browser versions still need to be recorded during development.

Proposed acceptance budgets: sustained 30 fps on the iPad low preset in the most demanding authored scene, and 60 fps target on the Mac/laptop when supported. Reduce reflection resolution, decorative detail, weather particles, and render resolution before sacrificing control response, simulation correctness, or readable mirrors. Report actual measurements; do not claim hardware coverage from desktop viewport emulation.

Hosted browser distribution installs/caches all required content for later offline play, with a clear “Ready offline” indicator only after verification. Desktop downloadable distribution bundles code, models, textures, and any audio without runtime CDNs or network calls. Prefer a standalone HTML build where feasible; test direct local launch before promising it. iPad offline delivery is the installed/cached browser experience, not an unverified Files-preview launch.

Save progression, settings, content, cards, and resumable state locally with versioned migrations and recoverable writes. Autosave between stages and at safe paused checkpoints; resuming mid-stage restores NPC/card state consistently. Provide progress export/import separately from content import. Handle blocked or unavailable browser storage with an explicit temporary-session notice and export option. An empty installation still exposes every stage and vehicle.

## 13. Build organization and release checks

Keep simulation, input actions, rendering/cameras, content loading, NPC/objective logic, scoring/progression, and storage separable. All built-in campaigns use the same content loader as imported content. Freeze and validate the file contract before authoring all stages. Build a complete representative stage across all three inputs and cameras, then complete the campaigns and cross-system verification inside the development run.

Required release evidence:

1. Exactly 3/7/12 authored stages; complete every campaign on all difficulties using its designated vehicle. Exercise prestige and ascension transitions with deterministic checks rather than relying on dozens of manual repeats.
2. Verify reversing, turn radius, front swing, overhang collisions, steering return, creep, stopping, slopes, and low-traction braking against explicit expected behavior. Predicted paths agree with the same simulation under their stated assumptions.
3. Demonstrate safe avoidance of opposing reversing cars, pedestrian crossing, and rejecting the undersized vacated spot. Verify eventual suitable openings and no NPC deadlock.
4. Verify difficulty failures; Relaxed recovery without run loss; Expert mirrors/camera restrictions; no proximity penalty for a safe slow curb approach.
5. Verify five distinct campaign offers, stable specialty draw, garage freedom, stage-specific bonus calculation, Expert bonus ladder, and full reset at ascension except its multiplier and historical records.
6. Verify 25/50/25 card category sampling, distinct compatible choices, all-challenge offers, skip/reroll budgets, saved draws, and no impossible card combinations.
7. Verify repair-price score scaling independently of mechanical damage, bounded patience points, non-farmable rewards, and once-only stage score commitment across retries and reloads.
8. Import a valid external pack, reject malformed/dangling/unsupported content with clear paths, preserve unsupported-by-editor fields on round trip, and keep two imported campaigns’ progression separate.
9. Play offline after restart; verify every vehicle/weather/card asset without network; test desktop download independently. Export, wipe local storage, and restore a saved run and imported campaign.
10. Exercise real keyboard/mouse, controller, and touch devices; test backgrounding, interruption, disconnect, viewport changes, mirrors, and legibility. Record any physical-device test that could not be performed as an open release limitation.
11. Play a fresh first-time experience and an experienced direct-to-lab path. Confirm hints fade when unnecessary and waiting safely does not trigger nagging.
12. Let Matthew try an unfamiliar parking setup, predict the car’s path, then experiment. Use his response as usability evidence; do not equate high game scores with proven real-world competence.

## 14. Final review items

The major product structure is settled. The highest-value remaining review is a representative screen and interaction prototype before completing the art/content. Proposed balance numbers, exact steering feel, hint timing, Standard reroll allowances, NPC density, and performance budgets require verification. The owner should review the interpretation that an unrestricted garage vehicle still earns progression credit but receives no campaign vehicle bonus unless eligible. No implementation has started as part of this specification work.
