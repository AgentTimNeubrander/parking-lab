# Parking Lab content format v1 — authoring contract

Design candidate, 24 December 2026. This is the normative proposed data contract for the first implementation and independent editors. It is not a claim that a game loader or JSON Schema validator has already been implemented. `examples/first-drive.parking.json` demonstrates a complete minimal pack, not one of the three shipped campaigns.

## 1. Transport, versions, and identity

Import/export UTF-8 JSON using `.parking.json`. A pack is self-contained data referencing the game's versioned built-in prefab/vehicle/condition catalogs. Version 1 has no executable scripts, arbitrary expressions, HTML, remote URLs, external file references, or arbitrary uploaded meshes. Larger asset-package support requires a future format extension.

Root fields (all required unless marked optional):

- `format`: literal `parking-lab-content`.
- `schemaVersion`: literal `1.0.0` for this version.
- `packId`: globally distinctive author-chosen lowercase ID, 1–96 characters, matching `[a-z0-9][a-z0-9._-]*`.
- `contentVersion`: semantic version string for the pack, e.g. `1.0.0`.
- `title`: nonempty plain text, at most 120 characters.
- `description`: plain text, at most 2,000 characters; optional.
- `author`: plain text, at most 120 characters; optional.
- `vehicles`, `cards`, `scenarios`, `campaigns`: arrays; empty arrays permitted except that at least one scenario or campaign must exist.
- `extensions`: optional object of namespaced, inert editor metadata. Preserve it on round trip.

All authored entities have an `id`, using the same ID grammar, and may have `extensions`. Entity IDs are unique within their collection. Scenario subobjects have IDs unique across that scenario's surfaces, spaces, objects, routes, actors, objectives, and triggers. References are case-sensitive. Pack-local entity references use the bare ID. Built-in references use the `builtin:` prefix. Cross-pack references are unsupported in v1; bundle required definitions.

Major schema mismatch is an error. Unknown minor-version fields require a supported migration or a clear unsupported-version error; never silently discard them. Unknown ordinary fields in a known schema version are errors; forward-compatible editor data belongs in `extensions`. Editors preserve all known game fields even when their UI cannot edit them.

Campaign progression key is the tuple `(packId, campaign.id, campaign.progressionRevision)`, stored as a tuple/serialized array rather than ambiguous string concatenation. `contentVersion` changes alone do not reset progress. Increase `progressionRevision` when changes invalidate completion comparability. An imported ID collision offers replace existing, keep existing, or import as a new copy with a new pack ID. No silent overwrite. A run pins its pack snapshot/content version until completion.

## 2. Shared values and coordinate conventions

Numbers must be finite. Units are meters, seconds, kilograms, degrees, meters/second, and meters/second squared. Positive x is east/right on a top-down plan; positive y is north/up; positive z is height. Vehicle heading 0 points along +y; 90 points along +x. Heading increases clockwise in plan view and is normalized into [0, 360). Renderers convert to their internal coordinates explicitly.

`Pose` is `{ "x": number, "y": number, "z": number, "headingDeg": number }`. Vehicle poses refer to the center of the body footprint at road-surface height; cabin/mirror offsets use the same local axes, with local +y forward. Vehicle model origin must not change with wheelbase edits.

`Rect` is `{ "x": number, "y": number, "width": positive number, "length": positive number, "headingDeg": number }`. Width is local x span and length is local y span, centered on x/y. `Bounds` is an axis-aligned `{ "minX", "minY", "maxX", "maxY" }`. `Color` is a six-digit `#RRGGBB` string.

`VehicleSelector` is either `{ "vehicleId": reference }` or `{ "class": className }`, never both. Classes: `micro`, `hatchback`, `sedan`, `compact-suv`, `midsize-suv`, `large-suv`, `minivan`, `pickup`, `large-truck`, `van`, `sports`, `supercar`, `offroad`, `limousine`. Class selectors choose a compatible distinct catalog entry using the saved run seed.

Built-in IDs used by v1 examples and the initial catalogs must include `builtin:family-sedan`, `builtin:family-suv`, `builtin:sedan-alt`, `builtin:midsize-suv`, `builtin:large-truck`, `builtin:microcar`, `builtin:offroader`, `builtin:supercar`, `builtin:angular-pickup`. An implementation must ship a machine-readable catalog describing every supported reference and prefab with the same release as the loader.

## 3. Vehicles

A vehicle entry requires `id`, `name`, and `baseVehicleId` (a built-in vehicle reference). Optional `color`, `class`, `dimensions`, `dynamics`, `equipment`, `appearance`, and `repairCostFactor` override that base. This inheritance is only one level and cannot form cycles. Model geometry must be procedurally adjustable to the supplied dimensions; report unsupported overrides rather than silently distorting wheel positions.

`appearance` optionally overrides `style` (`sedan`, `hatch`, `suv`, `pickup`, `van`, `sport`, `offroad`, `angular`, `limousine`, `fastback`), `twoTone` (boolean), `wheelRadius` (0.2–0.6 meters), `roofRack` (boolean), and `spoiler` (boolean). Each style uses a distinct procedural body and cabin silhouette. Actual body dimensions and axle locations remain the collision/physics source of truth; visual style does not secretly change them. Missing appearance fields inherit from the base vehicle.

`dimensions`, when supplied, is a complete object: `lengthM`, `widthM`, `heightM`, `wheelbaseM`, `trackM`, `frontOverhangM`, `rearOverhangM`. Length equals wheelbase plus both overhangs to within 0.01 m; track is less than body width. All are positive. Rear axle y is `-lengthM/2 + rearOverhangM`; front axle y adds wheelbase. These are not independent hidden model offsets.

`dynamics`, when supplied, contains any of: `massKg`, `maxSteerDeg`, `steeringRateDegPerSec`, `maxForwardMps`, `maxReverseMps`, `creepMps`, `accelMps2`, `brakeMps2`, `tractionScale`. Omitted members inherit from the base. Published catalog values must give numerical defaults. Require positive values, steer angle below 60 degrees, creep below both speed limits, and finite coherent acceleration/braking values. Steering-rate units refer to front road-wheel angle, not cabin wheel rotation. The engine derives inside/outside wheel angles and motion using its published vehicle model.

`equipment` optionally overrides `backupCamera` and `parkingSensors` booleans. Cabin viewpoint, mirror surfaces, camera pose/FOV, and visual steering-wheel ratio inherit from the built-in prefab in v1. Custom cabin geometry requires a later catalog addition. `repairCostFactor` is 0.75–3.00 inclusive and affects score only. Approximate vehicle classes are not claims of exact factory specifications.

## 4. Scenario records

Required: `id`, `title`, `briefing`, `bounds`, `spawn`, `environment`, `surfaces`, `objects`, `spaces`, `routes`, `actors`, `objectives`, `triggers`.

Optional: `description`, `tags` (array of strings), `requiredVehicleClass` (one class), `difficultyOverrides`, `prestigeOverrides`, `trafficVariants`, `scoring`, `hints`, `extensions`.

`spawn`: `{ "pose": Pose, "defaultVehicleId": reference }`. Spawn is stationary with parking brake applied. `requiredVehicleClass` is a compatibility constraint used for author validation and bonus/card selection; the garage can still choose another vehicle if a feasible version of the scenario exists. If none exists, explain incompatibility and offer another vehicle or a lab/practice adaptation; do not start an impossible scored run.

`environment`: `{ "lighting": "day"|"dusk"|"night", "weather": "clear"|"rain"|"fog"|"snow"|"ice"|"storm", "intensity": 0..1, "windMps": 0..30, "windHeadingDeg": 0..360, "visibilityM": positive number }`. Weather uses calibrated engine presets. Ice appearance alone cannot override surface traction; author slippery areas with surface profiles. Rendering and physical effects are explicitly documented by the engine's preset catalog.

`surfaces`: entries `{ "id", "rect": Rect, "elevationM", "gradeX", "gradeY", "profile", "priority" }`. `profile` is `dry-asphalt`, `wet-asphalt`, `packed-snow`, `ice`, or `gravel`. Grades are rise/run along world x/y, bounded to -0.15..0.15 in v1. Surface plane is `z = elevationM + gradeX*(x-rect.x) + gradeY*(y-rect.y)`. Highest priority wins in overlap; equal-priority overlap with different profiles/heights is invalid. There must be continuous drivable ground for valid routes. Validate transition slopes/heights; do not introduce invisible steps. Catalog profiles define traction and rolling resistance; imports cannot inject physics code.

`objects`: entries `{ "id", "prefab", "pose": Pose, "widthM", "lengthM", "heightM", "solid", "color"? }`. Prefabs: `box`, `curb`, `cone`, `pillar`, `tree`, `cart`, `barrier`, `building`, or a built-in vehicle reference for a parked car. `solid` is boolean; parked cars, pillars, barriers, buildings and curbs must be solid. Decorative foliage may be non-solid. Collision geometry matches its declared footprint and height.

`spaces`: entries `{ "id", "rect": Rect, "kind", "acceptedHeadingsDeg", "headingToleranceDeg", "initialOccupantActorId"? }`. Kind is `driveway`, `perpendicular`, `angled`, or `parallel`. Allowed headings are a nonempty angle array; a bidirectional bay normally lists two. A referenced initial occupant must be spawned within that space. Parking clearance is evaluated using the full vehicle body and required safety envelope, not wheel positions alone.

`routes`: entries `{ "id", "waypoints": [Waypoint, ...], "loop": boolean }`. At least two waypoints. A waypoint is `{ "pose": Pose, "targetSpeedMps": nonnegative number, "gear": "D"|"R", "waitSeconds": nonnegative number }`. NPC paths must be physically feasible for their vehicles; positions are guidance points, not teleport instructions. A gear reversal requires a stop. On a nonloop route, the actor stops at the final waypoint unless a trigger despawns it at an exit zone.

`actors`: entries `{ "id", "kind", "prefab", "pose": Pose, "routeId"?, "initialState", "behavior", "initialSpaceId"? }`. Kind is `driver`, `pedestrian`, or `animal`; prefab is a vehicle reference or `pedestrian`/`pedestrian-cart`. Initial state is `parked`, `waiting`, or `following-route`. Behavior is `courteous`, `cautious`, `distracted-reverse`, or `crossing`. A following-route actor requires a route. `distracted-reverse` may overlook the player but obeys scenario fairness/visibility bounds. Relaxed's pedestrian safety intervention is always engine-controlled. Occupancy derives from actual actor poses; authors cannot free an occupied bay by flipping a flag.

## 5. Objectives, triggers, and runtime semantics

Objectives are evaluated in array order. Each requires `id`, `type`, and `label`. Supported types and their additional fields:

- `park`: `spaceIds` (nonempty list), `headingToleranceDeg`, `marginM`, `maxSpeedMps`, `holdSeconds`, `requireSecured` (boolean). Accept any listed physically suitable free space. Full footprint must fit, speed must remain below threshold for the hold, and heading must satisfy both the objective and bay tolerance. Secured means stopped, gear P, and parking brake engaged. This adds a P control alongside D/R.
- `reach-zone`: `zone` (Rect), `maxSpeedMps`, `holdSeconds`. Vehicle reference point must stay inside the zone for the hold; crossing rapidly does not count.
- `yield`: `eventId` (ID of an actor/zone conflict defined below), `actorId`, `zone` (Rect), `maxPlayerSpeedMps`, `minYieldSeconds`. Complete only for a real predicted conflict with that actor at that zone, when the player yields outside the conflict until safe. Repeated idle waiting does not count again.

All objectives must complete for the stage to pass. Parking then departure can be two sequential objectives. A restart resets the stage's objectives, triggers, actor states, and seeded schedule to the saved stage-entry state; retry deductions persist as defined by the run rules. No imported objective can disable engine safety failures or directly award prestige.

A trigger is `{ "id", "when": Condition, "actions": [Action, ...], "once": true }`. Version 1 supports once-only triggers; loops must use routes or explicit distinct triggers, preventing runaway event loops. Conditions are checked at a fixed simulation tick. Due triggers execute in array order; effects become visible before the next tick. Time counts simulated, unpaused seconds since stage entry. An event-condition remains satisfied once it occurs, so pausing cannot miss it.

Condition variants:

- `{ "type": "elapsed", "seconds": nonnegative number }`
- `{ "type": "player-entered", "zone": Rect }`
- `{ "type": "objective-complete", "objectiveId": id }`
- `{ "type": "actor-route-complete", "actorId": id }`
- `{ "type": "all", "conditions": [Condition, ...] }`, maximum nesting depth 4.

Action variants:

- `{ "type": "start-route", "actorId", "routeId" }`
- `{ "type": "wait", "actorId" }` (actor decelerates safely and waits until another start-route action).
- `{ "type": "despawn", "actorId", "exitZone": Rect }` (allowed only when outside the player’s immediate interaction region and fully inside this validated exit area).
- `{ "type": "set-environment", "environment": Environment, "transitionSeconds": positive number }`
- `{ "type": "show-cue", "text": plainText }` (non-coaching scenario cue; cannot bypass Expert restrictions).

Spawns occur from the initial actor list; dynamic insertion is unsupported in v1. If a despawned actor has not yet entered its declared exit zone, defer removal until it enters and is outside the player’s immediate interaction region. Never hide unresolved hazards by despawning a nearby actor.

Optional `hints` is an array of `{ "id", "objectiveId", "text", "minIdleSeconds", "minFailedAttempts", "overlay": "none"|"wheels"|"swept-path" }`. These specify eligible cues, not mandatory timers; the engine recognizes safe waiting and difficulty restrictions before showing them. Demonstrations use recorded/authored controls in a future version, not executable scripts in this format.

## 6. Difficulty and prestige overrides

Scenario `difficultyOverrides` optionally maps `relaxed`, `standard`, and `expert` to a `ScenarioPatch`. `prestigeOverrides` optionally maps string keys `"1"`, `"2"`, `"3"` to a ScenarioPatch; these are cumulative in numeric order and ignored entirely on Relaxed.

ScenarioPatch permits only `environment` (complete replacement), `spawnPose` (Pose), `spaces` (complete replacement array), `actors` (complete replacement array), `routes` (complete replacement array), and `triggers` (complete replacement array). Omitted fields are unchanged. No arbitrary deep JSON patching. Every resolved combination must pass all reference, collision, route, and reachability checks. Difficulty never alters vehicle definitions or underlying surface-profile physics.

Resolution order: base scenario, selected difficulty patch, cumulative prestige patches when not Relaxed, then active card effects in acquisition order. `next-stage` effects expire after the immediate next stage is completed, not after an attempt/restart. Validate the final resolved scenario and selected vehicle before play. The UI shows meaningful changes before entry.

Optional `scoring`: `{ "completionPoints": integer 100..2000, "safetyCap": integer 0..500, "placementCap": integer 0..250, "conditionFactor": 1..1.5 }`. Defaults: 1000, 250, 100, 1.00. Engine difficulty/repair/vehicle/progression rules remain authoritative. Personal scores record pack identity/version and resolved conditions; unrelated imported campaigns are not presented as globally comparable.

## 7. Cards

Required: `id`, `title`, `description`, `category`, `duration`, `effects`. Optional `allowedDifficulties` (defaults all), `requiresTags` (defaults empty), and `extensions`.

Category is `benefit`, `tradeoff`, or `challenge`. Duration is `next-stage`, `run`, or `vehicle-replacement`. Effect variants:

- `{ "type": "environment", "environment": Environment }`
- `{ "type": "condition-factor", "factor": 1..1.25 }` (total resolved factor capped by engine at 1.50).
- `{ "type": "repair-factor", "factor": 0.5..1.5 }` (bounded engine scoring modifier only).
- `{ "type": "offer-vehicle", "vehicleId": reference, "slot": "default"|"specialty" }` (switch the selected vehicle and replace that offered slot for the rest of the run; all five remain distinct).
- `{ "type": "traffic-profile", "profile": "quiet"|"normal"|"busy" }` (selects authored compatible traffic variants; cannot arbitrarily add actors).
- `{ "type": "retry-credit", "count": integer 1..2 }` (for eligible stage-restart incidents only; cannot erase serious pedestrian/safety failure).

For traffic-profile effects, scenario optional `trafficVariants` maps `quiet`, `normal`, `busy` to ScenarioPatch; it is applied at the card-effect stage of resolution. A scenario without the requested authored profile makes that card incompatible. Exporters must include this explicit field; it is not an `extensions` field.

`vehicle-replacement` is allowed only for offer-vehicle effects, lasts the rest of the run, and is lost on run restart. Multiple effects are applied in listed order. Effect multiplication is bounded; repeats must never overflow or make a scenario impossible. No card may silently restore Expert learning overlays. Card category is sampled independently per offered slot using 0.25/0.50/0.25, then a distinct compatible card is selected from that category. Engine-provided fallback cards exist for each category.

## 8. Campaigns

Required fields:

- `id`, `title`, `description`, `progressionRevision` (positive integer).
- `defaultVehicleId`: vehicle reference.
- `alternativeVehicles`: exactly three VehicleSelectors, in order sedan, midsize SUV, large truck. The selectors must resolve to those classes, allowing a pickup marked as large-truck in the catalog.
- `specialtyPool`: nonempty list of distinct vehicle references, excluding the default and resolved alternatives.
- `stages`: nonempty ordered array `{ "id", "scenarioId" }`; stage IDs are unique within the campaign. One scenario may be reused with different stage IDs.
- `cardPool`: array of card references; empty means engine fallback deck only.

Optional `extensions`. All three difficulties, prestige rules, unrestricted garage, Expert bonus eligibility, and ascension reset semantics are engine rules inherited by every imported campaign. They cannot be redefined to grant progress on stage skip or disable safety failures. New campaign game modes require a future schema version.

A specialty is drawn from compatible candidates once per run. Resolve five distinct offers deterministically. Base Expert gives a bonus for the default only; prestige 1 adds alternative index 0; prestige 2 adds index 1; prestige 3 adds index 2 and specialty. Other vehicles still count for completion but have factor 1.00. Card replacements inherit the bonus eligibility of the slot they replace.

## 9. Validation and editor responsibilities

Perform structural validation before installing any data. Then resolve catalog references, pack references, objective/route/trigger references, override variants, selected vehicles, and card combinations. Errors include JSON path, code, and a short useful message; for example `/scenarios/0/objectives/0/spaceIds/0: UNKNOWN_SPACE: bay-east does not exist`.

Version 1 suggested load limits: 5 MiB JSON, 100 scenarios per pack, 20 campaigns, 50 authored vehicle variants, 200 cards, 1,000 static objects per scenario, 32 drivers and 24 pedestrians per scenario, 200 triggers, 2,000 total route waypoints, and 32 nested JSON levels. Implement bounded validation and reject rather than truncate. These are proposed limits to finalize against iPad profiling.

Semantic checks must cover finite/bounded numbers; unique IDs; valid refs; length/wheelbase consistency; world bounds; suitable spaces; no starting overlaps; navigable routes and turning envelopes; ground continuity; scene variants; timed/conditional objective reachability; and eventual parking opportunity. Geometric solvability requires runtime/editor tools and playtesting, not just JSON parsing. A structurally valid pack is not automatically a validated driving challenge.

A simple editor may support only spawn, obstacles, spaces, weather, and vehicle selection. It must round-trip routes, triggers, overrides, cards, campaigns, and extensions unchanged. If a simple edit breaks advanced references or feasibility, report it before export/installation. Never silently flatten away advanced content.

Export should be deterministic in field ordering and preserve IDs. External editors should be able to load the included example, move its bay, save it, and import it without modification to the game. The shipped implementation must supply a JSON Schema, catalog manifest, and runtime validation examples that conform to this document; any contract change must be made before independently authored content is promised compatible.

## 10. Save files are separate

Progress exports use a different discriminator, `parking-lab-save`, and separate versioned schema. They include pinned content snapshots or their full installed packs, selected vehicles, random generator state, offers, chosen cards, effect durations, reroll/skip counts, stage-entry and safe-checkpoint simulation states, incident ledger, scores, and per-campaign progression. Content imports must never be mistaken for progress grants. At ascension, only the ascension count's score effect persists as a gameplay benefit; historical results are informational.

### Animal actors

An actor with `kind: "animal"`, `prefab: "squirrel"`, and `behavior: "darting"` uses ordinary routes and triggers. Squirrels can dart across an aisle, scurry away from a nearby car, and reward a safe yield. They do not cause physical vehicle damage or pedestrian-style run failures. The built-in Pick Your Spot and Snow Place Like Home stages include an approach-triggered squirrel.

Vehicle-change cards select the replacement immediately for the next stage and keep it selected for subsequent stages. A later vehicle card or an explicit garage selection can change it again. Run-duration effects remain active through stage retries and expire when the run ends; `next-stage` effects expire only after that stage is completed. The card UI distinguishes “NEXT STOP ONLY” from “REST OF THIS RUN”.

Vehicle appearance also accepts `blackWheels`, `roofSpoiler`, and `boomerangLights` booleans. The `fastback` body profile gives the Civic-inspired hatch a sloping rear window and short rear deck. Dimensions for photo-inspired vehicles are approximate game parameters, not model-year factory measurements.
