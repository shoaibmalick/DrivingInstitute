import {
  g1SeedBankSchema,
  type G1QuestionFields,
  type G1SeedQuestion,
} from "../schema/g1-question.schema";

/**
 * The starter G1 practice-test bank: 60 sign questions and 66 rules questions.
 *
 * ## Where these come from
 *
 * Every question was written for Northline. None is copied from another
 * practice-test site — those are other people's copyrighted work, and several
 * of the popular ones are also out of date (many still give $2,000 as the
 * collision-reporting threshold; the handbook now says $5,000). Each answer
 * was checked against the Official MTO Driver's Handbook on ontario.ca, and
 * `source` names the handbook section it came from, so whoever edits a
 * question later knows where to re-check it.
 *
 * ## Text only
 *
 * The real test shows sign pictures. Here a sign is described in words — its
 * shape, colour and symbol — which tests the same knowledge (the shape and
 * colour *are* the meaning) without any images to host.
 *
 * ## This is a seed, not the live bank
 *
 * It is copied into the G1Question table the first time the bank is read, and
 * from then on staff edit it at /dashboard/g1-questions. Changing this file
 * afterwards does not change a live site — see server/services/g1QuestionService.ts.
 * `seedKey`s must never be reused for a different question.
 */

const SIGNS_SRC = "MTO Driver's Handbook — Traffic signs and lights: Signs";
const LIGHTS_SRC = "MTO Driver's Handbook — Traffic signs and lights: Traffic lights";
const PED_SRC = "MTO Driver's Handbook — Traffic signs and lights: Pedestrian signals";
const MARKINGS_SRC = "MTO Driver's Handbook — Traffic signs and lights: Pavement markings";

const LICENCE_SRC = "MTO Driver's Handbook — Getting your driver's licence";
const KEEPING_SRC = "MTO Driver's Handbook — Keeping your driver's licence";
const LOSE_SRC = "MTO Driver's Handbook — Other ways to lose your licence";
const READY_SRC = "MTO Driver's Handbook — Safe and responsible driving: Getting ready to drive";
const ALONG_SRC = "MTO Driver's Handbook — Safe and responsible driving: Driving along";
const SHARING_SRC = "MTO Driver's Handbook — Safe and responsible driving: Sharing the road";
const INTERSECTION_SRC =
  "MTO Driver's Handbook — Safe and responsible driving: Driving through intersections";
const STOPPING_SRC = "MTO Driver's Handbook — Safe and responsible driving: Stopping";
const DIRECTIONS_SRC = "MTO Driver's Handbook — Safe and responsible driving: Changing directions";
const POSITIONS_SRC = "MTO Driver's Handbook — Safe and responsible driving: Changing positions";
const PARKING_SRC = "MTO Driver's Handbook — Safe and responsible driving: Parking along roadways";
const FREEWAY_SRC = "MTO Driver's Handbook — Safe and responsible driving: Freeway driving";
const SITUATIONS_SRC =
  "MTO Driver's Handbook — Safe and responsible driving: Dealing with particular situations";
const WEATHER_SRC =
  "MTO Driver's Handbook — Safe and responsible driving: Driving at night and in bad weather";
const EMERGENCIES_SRC =
  "MTO Driver's Handbook — Safe and responsible driving: Dealing with emergencies";

type Fields = Omit<G1QuestionFields, "category">;

function sign(n: number, fields: Fields): G1SeedQuestion {
  return { seedKey: `signs-${String(n).padStart(3, "0")}`, category: "SIGNS", ...fields };
}

function rule(n: number, fields: Fields): G1SeedQuestion {
  return { seedKey: `rules-${String(n).padStart(3, "0")}`, category: "RULES", ...fields };
}

const signs: G1SeedQuestion[] = [
  // --- Shapes and colours --------------------------------------------------
  sign(1, {
    prompt: "An eight-sided red sign with white letters means:",
    options: [
      "Slow down and proceed if the way is clear",
      "Come to a complete stop",
      "Yield to traffic on your right",
      "Stop only if other vehicles are present",
    ],
    correctIndex: 1,
    explanation:
      "The octagon is used only for STOP. Come to a complete stop and go only when the way is clear.",
    source: SIGNS_SRC,
  }),
  sign(2, {
    prompt: "A triangular sign with a white background and a red border tells you to:",
    options: [
      "Stop completely before entering the intersection",
      "Watch for a railway crossing",
      "Let traffic in or near the intersection go first, stopping if necessary",
      "Merge without slowing down",
    ],
    correctIndex: 2,
    explanation:
      "That is a YIELD sign. Slow down or stop if necessary and let traffic in or approaching the intersection go first.",
    source: SIGNS_SRC,
  }),
  sign(3, {
    prompt: "A five-sided sign with a fluorescent yellow-green background warns that you are:",
    options: [
      "Entering a school zone",
      "Approaching a hospital",
      "Entering a construction zone",
      "Approaching a farm-vehicle crossing",
    ],
    correctIndex: 0,
    explanation:
      "The five-sided (pentagon) shape marks a school zone. Slow down, take extra care and watch for children.",
    source: SIGNS_SRC,
  }),
  sign(4, {
    prompt: "An X-shaped sign (a crossbuck) with a white background and red outline means:",
    options: [
      "Do not enter",
      "Intersection ahead",
      "Two roads merge ahead",
      "Railway tracks cross the road",
    ],
    correctIndex: 3,
    explanation:
      "The crossbuck marks a railway crossing. Slow down, look both ways for trains and be prepared to stop.",
    source: SIGNS_SRC,
  }),
  sign(5, {
    prompt: "Diamond-shaped signs with a yellow background and black symbols are:",
    options: [
      "Warning signs about dangerous or unusual conditions ahead",
      "Regulatory signs you must obey",
      "Information signs showing services",
      "Temporary signs for construction zones",
    ],
    correctIndex: 0,
    explanation:
      "Yellow diamonds are warning signs — curves, turns, dips, side roads and similar hazards ahead.",
    source: SIGNS_SRC,
  }),
  sign(6, {
    prompt: "A diamond-shaped sign with an orange background and black symbols warns of:",
    options: [
      "A school zone",
      "A hospital entrance",
      "Road work, detours or other temporary conditions",
      "A tourist attraction",
    ],
    correctIndex: 2,
    explanation:
      "Orange signs are temporary-condition signs: road work, detours, lane closures and traffic-control people.",
    source: SIGNS_SRC,
  }),
  sign(7, {
    prompt: "Rectangular signs with a green background and white letters usually:",
    options: [
      "Mark a no-stopping zone",
      "Show distances and destinations",
      "Warn of a sharp curve",
      "Mark a school bus loading zone",
    ],
    correctIndex: 1,
    explanation: "Green information and direction signs show destinations and distances.",
    source: SIGNS_SRC,
  }),
  sign(8, {
    prompt: "On a regulatory sign, a symbol inside a green circle means:",
    options: [
      "The activity is not allowed",
      "The activity is allowed only on weekends",
      "The activity is dangerous",
      "You may or must do the activity shown",
    ],
    correctIndex: 3,
    explanation:
      "A green circle means the activity inside it is allowed (or required). A red circle with a line through it means it is not allowed.",
    source: SIGNS_SRC,
  }),
  sign(9, {
    prompt: "On a regulatory sign, a red circle with a red line through a symbol means:",
    options: [
      "The activity shown is not allowed",
      "The activity shown is allowed with caution",
      "The activity shown is required",
      "The activity shown is allowed only at night",
    ],
    correctIndex: 0,
    explanation: "A red circle with a line through it always means the activity is prohibited.",
    source: SIGNS_SRC,
  }),
  sign(10, {
    prompt:
      "A regulatory sign shows a right-turn arrow inside a red circle with a red line through it. This means:",
    options: [
      "Right turns are allowed only on a green arrow",
      "No right turns at this intersection",
      "Right turn on red is allowed",
      "Right lane must turn right",
    ],
    correctIndex: 1,
    explanation: "The red circle and line prohibit what is shown inside — here, turning right.",
    source: SIGNS_SRC,
  }),
  sign(11, {
    prompt:
      "A regulatory sign shows a U-shaped arrow inside a red circle with a red line through it. This means:",
    options: ["U-turn lane ahead", "Road curves sharply ahead", "No U-turns", "Roundabout ahead"],
    correctIndex: 2,
    explanation:
      "A U-turn arrow crossed out by a red circle and line means U-turns are not allowed.",
    source: SIGNS_SRC,
  }),
  sign(12, {
    prompt:
      "An orange triangle with a red border on the back of a farm tractor or horse-drawn buggy means the vehicle:",
    options: [
      "Is carrying dangerous goods",
      "Is about to turn left",
      "Is wider than a normal lane",
      "Travels at 40 km/h or less",
    ],
    correctIndex: 3,
    explanation:
      "That is the slow-moving vehicle sign, required on vehicles that travel at 40 km/h or less. Reduce speed and pass only when safe.",
    source: SIGNS_SRC,
  }),
  sign(13, {
    prompt: "A long commercial vehicle (LCV) placard on the back of a truck tells you the vehicle:",
    options: [
      "Is carrying hazardous materials",
      "Is a double-trailer vehicle that can be up to 40 metres long",
      "Is not allowed on freeways",
      "Is a school vehicle",
    ],
    correctIndex: 1,
    explanation:
      "LCVs are double-trailer trucks up to 40 m long. Expect their extra length and limited speed before you pass.",
    source: SIGNS_SRC,
  }),
  // --- Warning signs -------------------------------------------------------
  sign(14, {
    prompt: "A group of chevron (arrowhead) signs on the outside of a curve is there to:",
    options: [
      "Show the direction of a detour",
      "Mark a passing lane",
      "Guide drivers around a sharp curve",
      "Warn of a divided highway ending",
    ],
    correctIndex: 2,
    explanation: "Chevron signs are posted in groups to guide drivers around sharp curves.",
    source: SIGNS_SRC,
  }),
  sign(15, {
    prompt: "A small plate showing a number below a yellow curve-warning sign tells you:",
    options: [
      "The maximum safe speed for the curve",
      "The distance to the curve in metres",
      "The minimum speed on the curve",
      "The highway number",
    ],
    correctIndex: 0,
    explanation: "The speed plate under a curve sign gives the maximum safe speed for that curve.",
    source: SIGNS_SRC,
  }),
  sign(16, {
    prompt: "A warning sign with a black-and-white checkerboard border means:",
    options: [
      "A finish line or race area ahead",
      "A sharp bend or turn where extra caution is needed",
      "A railway crossing without gates",
      "A dead-end road",
    ],
    correctIndex: 1,
    explanation: "The checkerboard border signals danger at a sharp bend or turn. Slow down.",
    source: SIGNS_SRC,
  }),
  sign(17, {
    prompt:
      "A yellow diamond sign showing arrows in a circle (a roundabout ahead sign) tells you to reduce speed. Which way does traffic travel in the roundabout?",
    options: [
      "Clockwise",
      "Either direction",
      "In the direction of the first exit",
      "Counter-clockwise",
    ],
    correctIndex: 3,
    explanation:
      "Roundabout traffic in Ontario travels counter-clockwise, keeping right of the central island.",
    source: SIGNS_SRC,
  }),
  sign(18, {
    prompt: "On an 'intersection ahead' warning sign, what does the arrow show?",
    options: [
      "The road that has the right-of-way",
      "The road with a lower speed limit",
      "The road that is closed",
      "The road with a stop sign",
    ],
    correctIndex: 0,
    explanation:
      "On an intersection-ahead sign, the arrow shows which direction has the right-of-way.",
    source: SIGNS_SRC,
  }),
  sign(19, {
    prompt: "A yellow 'share the road' sign showing a bicycle and a car warns motorists to:",
    options: [
      "Use the bicycle lane to pass",
      "Sound the horn before passing a cyclist",
      "Give cyclists safe space and take extra care",
      "Expect a bicycle-only road ahead",
    ],
    correctIndex: 2,
    explanation:
      "Share the road signs remind drivers to leave safe space for cyclists and other vehicles.",
    source: SIGNS_SRC,
  }),
  sign(20, {
    prompt: "A yellow 'hidden school bus stop ahead' warning sign tells you to:",
    options: [
      "Use the right lane only",
      "Slow down and watch for children and a school bus with flashing red lights",
      "Expect school buses to pass you",
      "Stop and wait for a crossing guard",
    ],
    correctIndex: 1,
    explanation:
      "This warns of a school bus stop you cannot yet see. Slow down and watch for children and a stopped bus.",
    source: SIGNS_SRC,
  }),
  sign(21, {
    prompt: "A school crossing warning sign means you should:",
    options: [
      "Watch for children and follow the directions of crossing guards or school safety patrollers",
      "Drive at the posted speed but sound your horn",
      "Stop only when a school bus is present",
      "Expect a school bus loading zone",
    ],
    correctIndex: 0,
    explanation: "Watch for children and obey crossing guards and school safety patrollers.",
    source: SIGNS_SRC,
  }),
  sign(22, {
    prompt: "A warning sign for a bus or fire truck entrance on the right means:",
    options: [
      "Emergency vehicles may pass on the right",
      "Pull to the right and stop",
      "An entrance on the right where these vehicles may enter — be ready to yield",
      "A fire station is closed",
    ],
    correctIndex: 2,
    explanation:
      "These signs warn of an entrance on the right used by buses or fire trucks. Be prepared to yield to them.",
    source: SIGNS_SRC,
  }),
  sign(23, {
    prompt: "A pedestrian crossover sign tells drivers to:",
    options: [
      "Sound the horn to warn pedestrians",
      "Be prepared to stop and yield the right-of-way to pedestrians",
      "Speed up so pedestrians can cross behind you",
      "Stop only when a crossing guard is present",
    ],
    correctIndex: 1,
    explanation: "At a pedestrian crossover you must be ready to stop and let pedestrians cross.",
    source: SIGNS_SRC,
  }),
  sign(24, {
    prompt: "A yellow warning sign showing a bicycle means:",
    options: [
      "Bicycles prohibited",
      "Bicycle repair shop ahead",
      "Bicycle lane ends",
      "A bicycle crossing ahead",
    ],
    correctIndex: 3,
    explanation: "This sign warns of a bicycle crossing ahead.",
    source: SIGNS_SRC,
  }),
  // --- School and community zones -----------------------------------------
  sign(25, {
    prompt: "A regulatory sign reading 'Stop for school bus when signals flashing' means:",
    options: [
      "You must stop when a school bus has its signal lights flashing",
      "Only buses must stop at this location",
      "You may pass a school bus slowly",
      "The road is a school bus route on weekdays only",
    ],
    correctIndex: 0,
    explanation: "You are required to stop for a school bus whose signal lights are flashing.",
    source: SIGNS_SRC,
  }),
  sign(26, {
    prompt: "A 'school bus loading zone' sign marks an area where:",
    options: [
      "Drivers may park while picking up children",
      "School buses load and unload without using red alternating lights and a stop arm",
      "School buses are not permitted",
      "All vehicles must stop at all times",
    ],
    correctIndex: 1,
    explanation:
      "In a school bus loading zone buses load and unload without their red lights and stop arm, so drivers must watch carefully.",
    source: SIGNS_SRC,
  }),
  sign(27, {
    prompt: "A 'community safety zone' sign tells you that:",
    options: [
      "The speed limit is always 30 km/h",
      "Parking is free",
      "Traffic offences in this area carry increased fines",
      "Police do not patrol this area",
    ],
    correctIndex: 2,
    explanation:
      "Communities designate these zones where pedestrians are at special risk; fines for traffic offences are increased.",
    source: SIGNS_SRC,
  }),
  sign(28, {
    prompt: "A school-zone speed limit sign with yellow lights means the lower limit applies:",
    options: [
      "At all times of day",
      "Only on weekends",
      "Only in July and August",
      "When the yellow lights are flashing",
    ],
    correctIndex: 3,
    explanation:
      "The reduced school-zone limit applies during school hours when the yellow lights are flashing.",
    source: SIGNS_SRC,
  }),
  // --- Temporary conditions -----------------------------------------------
  sign(29, {
    prompt: "In a construction zone where workers are present, speeding fines are:",
    options: ["Waived", "Doubled", "The same as anywhere else", "Reduced by half"],
    correctIndex: 1,
    explanation: "Speeding fines double in construction zones when workers are present.",
    source: SIGNS_SRC,
  }),
  sign(30, {
    prompt: "A sign on a vehicle reading 'Pilot vehicle' or 'Pace vehicle — do not pass' means:",
    options: [
      "Do not pass the vehicle bearing this sign",
      "Pass the vehicle on the left only",
      "The vehicle is an emergency vehicle",
      "The vehicle is carrying an oversize load and you must pass quickly",
    ],
    correctIndex: 0,
    explanation: "Never pass a pilot or pace vehicle displaying this sign.",
    source: SIGNS_SRC,
  }),
  sign(31, {
    prompt: "Temporary flashing arrow signs in a construction area show:",
    options: [
      "The direction to follow on a temporary detour",
      "That the road is closed in both directions",
      "Where to park",
      "That the speed limit has increased",
    ],
    correctIndex: 0,
    explanation: "Flashing arrows direct you along a temporary detour.",
    source: SIGNS_SRC,
  }),
  sign(32, {
    prompt: "When you see an orange 'Detour' sign you should:",
    options: [
      "Ignore it if you know the area",
      "Follow detour markers until you return to your regular route",
      "Stop and wait for a traffic-control person",
      "Turn around and go back",
    ],
    correctIndex: 1,
    explanation: "Follow the detour markers until you are back on the regular route.",
    source: SIGNS_SRC,
  }),
  sign(33, {
    prompt: "A traffic-control person in a construction zone holds up a STOP sign. You must:",
    options: [
      "Slow down and continue carefully",
      "Stop only if workers are on the road",
      "Stop and wait until the sign is changed or you are directed to proceed",
      "Sound your horn and proceed",
    ],
    correctIndex: 2,
    explanation:
      "It is an offence to disobey a STOP or SLOW sign held by a traffic-control person.",
    source: SITUATIONS_SRC,
  }),
  sign(34, {
    prompt: "A green 'EDR' (Emergency Detour Route) sign marks:",
    options: [
      "An exit for emergency vehicles only",
      "A road for evacuations during a flood",
      "An alternative route used during unscheduled provincial highway closures",
      "The nearest hospital",
    ],
    correctIndex: 2,
    explanation:
      "EDR signs guide drivers around an unscheduled highway closure and back to the highway.",
    source: SIGNS_SRC,
  }),
  // --- Lanes, freeways and information ------------------------------------
  sign(35, {
    prompt: "A high-occupancy vehicle (HOV) lane sign means the lane may be used by:",
    options: [
      "Any vehicle during off-peak hours",
      "Trucks only",
      "Buses and vehicles carrying at least the posted minimum number of people",
      "Only electric vehicles",
    ],
    correctIndex: 2,
    explanation:
      "HOV lanes are reserved for public vehicles such as buses and for vehicles carrying the minimum number of occupants shown.",
    source: SIGNS_SRC,
  }),
  sign(36, {
    prompt: "Lane-use signs over or beside a lane can restrict that lane to:",
    options: [
      "Specific vehicle types, such as buses, taxis, bicycles or vehicles carrying three or more people",
      "Drivers with a full G licence",
      "Vehicles travelling below 40 km/h",
      "Emergency vehicles only, at all times",
    ],
    correctIndex: 0,
    explanation: "Reserved-lane signs show which vehicle types may use a lane.",
    source: SIGNS_SRC,
  }),
  sign(37, {
    prompt: "On freeway advance signs, an exit lane is sometimes shown in a yellow box marked:",
    options: ["LEFT", "ONLY", "SLOW", "EXIT"],
    correctIndex: 3,
    explanation: "Exit lanes may be shown in a yellow box marked 'exit'.",
    source: SIGNS_SRC,
  }),
  sign(38, {
    prompt: "Freeway exit numbers correspond to:",
    options: [
      "The order in which exits were built",
      "The distance from the start of the freeway",
      "The speed limit on the exit ramp",
      "The number of the next town",
    ],
    correctIndex: 1,
    explanation:
      "Exit numbers match the distance from the start of the freeway, so subtracting two exit numbers gives the distance between them.",
    source: SIGNS_SRC,
  }),
  sign(39, {
    prompt: "Electronic variable message signs over a freeway are used to:",
    options: [
      "Advertise local businesses",
      "Show delays and lane closures ahead as traffic conditions change",
      "Display the time and temperature only",
      "Show your vehicle's speed",
    ],
    correctIndex: 1,
    explanation:
      "Variable message signs change with traffic conditions to warn of delays and closures.",
    source: SIGNS_SRC,
  }),
  sign(40, {
    prompt: "A 'VIA' sign tells you:",
    options: [
      "The roads to follow to reach a destination",
      "That a road is closed to through traffic",
      "Where a toll is collected",
      "That you are entering a village",
    ],
    correctIndex: 0,
    explanation: "VIA signs show the roads to take to reach a destination.",
    source: SIGNS_SRC,
  }),
  sign(41, {
    prompt: "A black-and-white regulatory sign with an arrow and the words 'ONE WAY' means:",
    options: [
      "Turn only in the direction of the arrow at the next intersection",
      "Traffic on this road may travel in the direction of the arrow only",
      "One lane is closed ahead",
      "Only one vehicle at a time may cross the bridge",
    ],
    correctIndex: 1,
    explanation: "Traffic on a one-way road may only travel in the direction shown.",
    source: SIGNS_SRC,
  }),
  // --- Traffic lights -----------------------------------------------------
  sign(42, {
    prompt: "You are approaching a green light that has been green for a while. You should:",
    options: [
      "Speed up to get through before it changes",
      "Proceed at a steady speed and be ready to stop if it turns yellow",
      "Stop and wait for a fresh green",
      "Sound your horn to warn cross traffic",
    ],
    correctIndex: 1,
    explanation:
      "A 'stale' green may change soon. Keep a steady speed and be ready to stop if it turns yellow.",
    source: INTERSECTION_SRC,
  }),
  sign(43, {
    prompt: "A steady yellow (amber) traffic light means:",
    options: [
      "Speed up to clear the intersection",
      "Stop if you can do so safely; otherwise proceed with caution",
      "Pedestrians may now cross",
      "Turn left only",
    ],
    correctIndex: 1,
    explanation:
      "On yellow, stop if you safely can. If you are too close to stop safely, proceed with caution.",
    source: LIGHTS_SRC,
  }),
  sign(44, {
    prompt: "At a red light with no stop line or crosswalk marked, you must stop:",
    options: [
      "In the middle of the intersection",
      "At the edge of the sidewalk",
      "Wherever you can see best",
      "One car length past the light",
    ],
    correctIndex: 1,
    explanation:
      "Stop at the stop line; if there is none, at the crosswalk; if there is no crosswalk, at the edge of the sidewalk.",
    source: LIGHTS_SRC,
  }),
  sign(45, {
    prompt: "A flashing red traffic light means:",
    options: [
      "Proceed with caution without stopping",
      "The light is broken; ignore it",
      "Come to a complete stop and proceed only when it is safe",
      "Emergency vehicles are approaching",
    ],
    correctIndex: 2,
    explanation: "Treat a flashing red light like a stop sign: stop completely, then go when safe.",
    source: LIGHTS_SRC,
  }),
  sign(46, {
    prompt: "A flashing yellow (amber) traffic light means:",
    options: [
      "Approach and proceed through the intersection with caution",
      "Stop and wait for green",
      "Only turning vehicles may proceed",
      "The road is closed ahead",
    ],
    correctIndex: 0,
    explanation: "A flashing amber light means drive through with caution.",
    source: LIGHTS_SRC,
  }),
  sign(47, {
    prompt:
      "A flashing green light or a left-pointing green arrow together with a green light (an advance green) means:",
    options: [
      "You must turn left",
      "Oncoming traffic also has a green light",
      "You may turn left, go straight or turn right, because oncoming traffic faces a red light",
      "Pedestrians may cross in all directions",
    ],
    correctIndex: 2,
    explanation:
      "With an advance green you may go in any direction from the proper lane; oncoming traffic is held on red.",
    source: LIGHTS_SRC,
  }),
  sign(48, {
    prompt: "A red light with a green arrow pointing left means:",
    options: [
      "You may turn left from the left-turn lane",
      "You must stop and wait for the arrow to turn red",
      "You may go straight through the intersection",
      "Pedestrians may cross in front of you",
    ],
    correctIndex: 0,
    explanation:
      "A green left arrow with a red light allows left turns from the left-turn lane. Opposing left turns may also be moving.",
    source: LIGHTS_SRC,
  }),
  sign(49, {
    prompt: "Unless a sign prohibits it, you may turn right on a red light:",
    options: [
      "Without stopping, if no one is coming",
      "Only when a police officer waves you through",
      "After coming to a complete stop and when the way is clear",
      "Only between midnight and 6 a.m.",
    ],
    correctIndex: 2,
    explanation:
      "Right on red is allowed after a complete stop, when the way is clear and no sign forbids it.",
    source: LIGHTS_SRC,
  }),
  sign(50, {
    prompt: "A left turn on a red light is allowed only when:",
    options: [
      "Turning from a one-way road onto another one-way road, after a complete stop",
      "There is no oncoming traffic",
      "You are in the far-left lane of any road",
      "It is never allowed in Ontario",
    ],
    correctIndex: 0,
    explanation:
      "You may turn left on red only from a one-way road onto a one-way road, after stopping completely and when clear.",
    source: LIGHTS_SRC,
  }),
  sign(51, {
    prompt:
      "The traffic lights at an intersection are completely dark because of a power failure. You should:",
    options: [
      "Proceed at normal speed if you are on the main road",
      "Treat the intersection as an all-way stop",
      "Sound your horn and drive through",
      "Wait for the power to return",
    ],
    correctIndex: 1,
    explanation:
      "A blank signal is treated like an all-way stop: yield to vehicles already in the intersection and those entering from your right.",
    source: LIGHTS_SRC,
  }),
  sign(52, {
    prompt: "When a transit priority signal (a white vertical bar) is shown, drivers must:",
    options: [
      "Proceed straight on their own green",
      "Yield to the transit vehicle, which has priority",
      "Follow the bus through the intersection",
      "Use the transit lane",
    ],
    correctIndex: 1,
    explanation:
      "Transit priority signals give buses and streetcars priority; other traffic must yield.",
    source: LIGHTS_SRC,
  }),
  sign(53, {
    prompt:
      "At a fully protected left-turn signal, the left-turn arrow turns yellow while you are already in the intersection. You should:",
    options: [
      "Back up out of the intersection",
      "Stop where you are",
      "Complete your turn with caution",
      "Wait for the next green arrow",
    ],
    correctIndex: 2,
    explanation:
      "If the light turns yellow while you are in the intersection, complete the turn with caution.",
    source: LIGHTS_SRC,
  }),
  // --- Pedestrian signals -------------------------------------------------
  sign(54, {
    prompt: "A flashing or steady orange hand on a pedestrian signal means:",
    options: [
      "Pedestrians must not begin to cross",
      "Pedestrians may cross if no cars are coming",
      "Vehicles must stop",
      "Pedestrians have the right-of-way over all vehicles",
    ],
    correctIndex: 0,
    explanation:
      "Pedestrians must not start crossing on an orange hand. Anyone already crossing should finish quickly.",
    source: PED_SRC,
  }),
  sign(55, {
    prompt:
      "Intersection pedestrian signals (IPS) on a busy main road have traffic lights for the main road. What controls the smaller crossroad?",
    options: [
      "Yield signs",
      "Its own traffic lights",
      "Stop signs",
      "Nothing — it is uncontrolled",
    ],
    correctIndex: 2,
    explanation:
      "At an IPS the main road has traffic lights and the side road is controlled by stop signs.",
    source: PED_SRC,
  }),
  // --- Pavement markings --------------------------------------------------
  sign(56, {
    prompt: "Yellow lines on the pavement separate:",
    options: [
      "Traffic moving in the same direction",
      "Parking spaces",
      "Traffic moving in opposite directions",
      "Bicycle lanes from car lanes",
    ],
    correctIndex: 2,
    explanation:
      "Yellow lines divide traffic going in opposite directions; white lines divide traffic going the same way.",
    source: MARKINGS_SRC,
  }),
  sign(57, {
    prompt: "You are driving with a solid yellow line on your left. This means:",
    options: [
      "Passing is allowed if you are quick",
      "Passing is unsafe",
      "You are in a turning lane",
      "You must stay at least 1 metre from the line",
    ],
    correctIndex: 1,
    explanation: "A solid line on your side of the centre line means it is unsafe to pass.",
    source: MARKINGS_SRC,
  }),
  sign(58, {
    prompt: "Wide, closely spaced broken lines (continuity lines) on your LEFT mean:",
    options: [
      "Your lane is ending or exiting — change lanes to continue straight",
      "Passing is allowed",
      "A bicycle lane is beside you",
      "Your lane continues unaffected",
    ],
    correctIndex: 0,
    explanation:
      "Continuity lines on your left mean your lane is ending or exiting. On your right, your lane continues.",
    source: MARKINGS_SRC,
  }),
  sign(59, {
    prompt:
      "Two white double parallel lines across the road with an X in each approaching lane, plus overhead yellow lights, mark a:",
    options: [
      "Railway crossing",
      "School bus loading zone",
      "Bicycle crossing",
      "Pedestrian crossover",
    ],
    correctIndex: 3,
    explanation:
      "These mark a pedestrian crossover. Stop before the line and yield until pedestrians have completely cleared the road.",
    source: MARKINGS_SRC,
  }),
  sign(60, {
    prompt: "A white arrow painted in your lane means:",
    options: [
      "You may only travel in the direction of the arrow",
      "The lane is for buses",
      "You must change lanes",
      "It is a suggestion only",
    ],
    correctIndex: 0,
    explanation: "Lane arrows show the only direction you may travel from that lane.",
    source: MARKINGS_SRC,
  }),
];

const rules: G1SeedQuestion[] = [
  // --- Graduated licensing -------------------------------------------------
  rule(1, {
    prompt: "What is the minimum age to apply for a G1 licence in Ontario?",
    options: ["14", "15", "16", "18"],
    correctIndex: 2,
    explanation: "You must be at least 16 and pass a vision test and a knowledge test.",
    source: LICENCE_SRC,
  }),
  rule(2, {
    prompt: "What must a G1 driver's blood-alcohol level be when driving?",
    options: ["Less than 0.08%", "Less than 0.05%", "Less than 0.02%", "Zero"],
    correctIndex: 3,
    explanation: "Level One drivers must have a blood-alcohol level of zero.",
    source: LICENCE_SRC,
  }),
  rule(3, {
    prompt:
      "A G1 driver's accompanying driver must hold a valid Class G (or higher) licence and have at least how many years of driving experience?",
    options: ["One", "Two", "Four", "Ten"],
    correctIndex: 2,
    explanation: "The accompanying driver needs at least four years of driving experience.",
    source: LICENCE_SRC,
  }),
  rule(4, {
    prompt: "The accompanying driver for a G1 driver must have a blood-alcohol level of:",
    options: ["Zero", "Less than 0.05%", "Less than 0.08%", "Less than 0.10%"],
    correctIndex: 1,
    explanation: "The accompanying driver's blood-alcohol level must be below 0.05%.",
    source: LICENCE_SRC,
  }),
  rule(5, {
    prompt: "Where must the accompanying driver sit when a G1 driver is driving?",
    options: [
      "Anywhere in the vehicle",
      "Directly behind the driver",
      "In the front passenger seat",
      "In the back seat on the passenger side",
    ],
    correctIndex: 2,
    explanation: "The accompanying driver must sit in the front passenger seat.",
    source: LICENCE_SRC,
  }),
  rule(6, {
    prompt: "Between which hours may a G1 driver NOT drive?",
    options: [
      "10 p.m. and 6 a.m.",
      "Midnight and 5 a.m.",
      "9 p.m. and 5 a.m.",
      "Sunset and sunrise",
    ],
    correctIndex: 1,
    explanation: "G1 drivers may not drive between midnight and 5 a.m.",
    source: LICENCE_SRC,
  }),
  rule(7, {
    prompt:
      "A G1 driver may not drive on 400-series highways with a posted limit above 80 km/h, or on roads like the QEW and Gardiner Expressway, unless:",
    options: [
      "It is daytime",
      "The accompanying driver is a driving instructor",
      "Traffic is light",
      "They have held the G1 for six months",
    ],
    correctIndex: 1,
    explanation:
      "These high-speed roads are off-limits to G1 drivers unless the accompanying driver is a driving instructor.",
    source: LICENCE_SRC,
  }),
  rule(8, {
    prompt:
      "How long must you normally hold a G1 licence before taking the G2 road test, if you have NOT completed an approved driver education course?",
    options: ["6 months", "8 months", "12 months", "18 months"],
    correctIndex: 2,
    explanation: "Level One normally lasts 12 months.",
    source: LICENCE_SRC,
  }),
  rule(9, {
    prompt:
      "Completing a ministry-approved beginner driver education (BDE) course lets you take the G2 road test after holding your G1 for:",
    options: ["4 months", "6 months", "8 months", "10 months"],
    correctIndex: 2,
    explanation: "With an approved BDE course, the Level One period can be reduced to 8 months.",
    source: LICENCE_SRC,
  }),
  rule(10, {
    prompt: "How long must you hold a G2 licence before you can take the G road test?",
    options: ["6 months", "8 months", "12 months", "24 months"],
    correctIndex: 2,
    explanation: "Level Two lasts at least 12 months.",
    source: LICENCE_SRC,
  }),
  rule(11, {
    prompt:
      "In their first six months, a G2 driver aged 19 or under driving between midnight and 5 a.m. may carry how many passengers aged 19 or under?",
    options: ["None", "One", "Two", "Three"],
    correctIndex: 1,
    explanation:
      "Only one passenger aged 19 or under is allowed in that time window during the first six months (exemptions apply for a fully licensed front-seat driver or immediate family).",
    source: LICENCE_SRC,
  }),
  rule(12, {
    prompt:
      "Which drivers must have a blood-alcohol level of zero, regardless of the licence class they hold?",
    options: [
      "Drivers aged 21 and under",
      "Drivers aged 25 and under",
      "Only G1 drivers",
      "Only commercial drivers",
    ],
    correctIndex: 0,
    explanation:
      "All drivers 21 and under must have zero blood alcohol, whatever their licence class.",
    source: LICENCE_SRC,
  }),
  rule(13, {
    prompt: "Before every G1 trip, the driver must make sure that:",
    options: [
      "Every passenger has a working seatbelt",
      "The vehicle has winter tires",
      "There are no more than two passengers",
      "The radio is turned off",
    ],
    correctIndex: 0,
    explanation: "G1 drivers may carry only as many passengers as there are working seatbelts.",
    source: LICENCE_SRC,
  }),
  // --- Demerit points and suspensions -------------------------------------
  rule(14, {
    prompt:
      "A novice (G1 or G2) driver who accumulates 9 or more demerit points within two years faces:",
    options: [
      "A warning letter only",
      "A 60-day licence suspension",
      "A $500 fine",
      "Nothing until 15 points",
    ],
    correctIndex: 1,
    explanation:
      "At 9 or more points a novice driver's licence is suspended for 60 days. Points are reduced to four afterwards.",
    source: KEEPING_SRC,
  }),
  rule(15, {
    prompt: "At how many demerit points does a novice driver receive a first warning letter?",
    options: ["2", "4", "6", "9"],
    correctIndex: 0,
    explanation:
      "Novice drivers get a warning letter at 2 or more points and a second warning at 6.",
    source: KEEPING_SRC,
  }),
  rule(16, {
    prompt:
      "A fully licensed driver's licence is suspended for 30 days when they reach how many demerit points?",
    options: ["9", "12", "15", "20"],
    correctIndex: 2,
    explanation:
      "Fully licensed drivers are warned at 6 and 9 points and suspended for 30 days at 15.",
    source: KEEPING_SRC,
  }),
  rule(17, {
    prompt: "Failing to remain at the scene of a collision carries how many demerit points?",
    options: ["3", "4", "6", "7"],
    correctIndex: 3,
    explanation:
      "Failing to remain at a collision and failing to stop for police each carry 7 points.",
    source: KEEPING_SRC,
  }),
  rule(18, {
    prompt:
      "Failing to stop for a school bus with its red lights flashing carries how many demerit points?",
    options: ["2", "3", "4", "6"],
    correctIndex: 3,
    explanation: "It carries 6 points, plus a heavy fine, for a first offence.",
    source: KEEPING_SRC,
  }),
  rule(19, {
    prompt: "Exceeding the speed limit by 30 to 49 km/h carries how many demerit points?",
    options: ["2", "3", "4", "6"],
    correctIndex: 2,
    explanation:
      "30–49 km/h over is 4 points; 16–29 over is 3 points; 50 or more over is 6 points.",
    source: KEEPING_SRC,
  }),
  rule(20, {
    prompt: "Exceeding the speed limit by 16 to 29 km/h carries how many demerit points?",
    options: ["2", "3", "4", "5"],
    correctIndex: 1,
    explanation: "16–29 km/h over the limit carries 3 demerit points.",
    source: KEEPING_SRC,
  }),
  rule(21, {
    prompt:
      "Driving while holding or using a hand-held phone or other wireless device carries how many demerit points?",
    options: ["0 — it is a fine only", "2", "3", "6"],
    correctIndex: 2,
    explanation: "Hand-held device use carries 3 demerit points in addition to the fine.",
    source: KEEPING_SRC,
  }),
  rule(22, {
    prompt: "Following another vehicle too closely carries how many demerit points?",
    options: ["2", "3", "4", "7"],
    correctIndex: 2,
    explanation: "Following too closely carries 4 demerit points.",
    source: KEEPING_SRC,
  }),
  rule(23, {
    prompt: "A driver who fails to wear a seatbelt receives a fine and how many demerit points?",
    options: ["None", "2", "3", "4"],
    correctIndex: 1,
    explanation: "Not wearing a seatbelt is 2 demerit points as well as a fine.",
    source: KEEPING_SRC,
  }),
  rule(24, {
    prompt: "Careless driving carries how many demerit points?",
    options: ["3", "4", "6", "7"],
    correctIndex: 2,
    explanation: "Careless driving and racing each carry 6 demerit points.",
    source: KEEPING_SRC,
  }),
  // --- Impaired, aggressive and other suspensions --------------------------
  rule(25, {
    prompt:
      "A fully licensed driver caught with a blood-alcohol level in the 'warn range' (0.05 to 0.08) for the first time receives an immediate roadside suspension of:",
    options: ["24 hours", "3 days", "30 days", "90 days"],
    correctIndex: 1,
    explanation:
      "A first warn-range occurrence is a 3-day suspension; a second is 7 days, plus a remedial alcohol-education program.",
    source: LOSE_SRC,
  }),
  rule(26, {
    prompt:
      "A driver caught with a blood-alcohol level over 0.08 faces an immediate roadside licence suspension of:",
    options: ["7 days", "30 days", "90 days", "One year"],
    correctIndex: 2,
    explanation:
      "Over 0.08 brings an immediate 90-day administrative suspension (separate from any criminal charges) and a 7-day vehicle impoundment.",
    source: LOSE_SRC,
  }),
  rule(27, {
    prompt:
      "If a driver refuses a police demand for a breath sample, their vehicle is impounded for:",
    options: ["1 day", "7 days", "30 days", "It is not impounded"],
    correctIndex: 1,
    explanation:
      "Refusing a police demand, like blowing over 0.08, brings a 7-day vehicle impoundment.",
    source: LOSE_SRC,
  }),
  rule(28, {
    prompt: "A driver aged 21 or under who is found with any alcohol in their blood receives:",
    options: [
      "A warning only",
      "A 24-hour roadside suspension, and if convicted, a fine and at least a 30-day suspension",
      "A 7-day suspension only",
      "No penalty if under 0.05",
    ],
    correctIndex: 1,
    explanation:
      "Young drivers get an immediate 24-hour suspension and, if convicted, a fine and a suspension of at least 30 days.",
    source: LOSE_SRC,
  }),
  rule(29, {
    prompt: "Which of these is listed as prohibited stunt or aggressive driving?",
    options: [
      "Driving 10 km/h over the limit on a freeway",
      "Driving 40 km/h or more over the limit on a road posted under 80 km/h",
      "Driving 20 km/h under the limit",
      "Using cruise control in rain",
    ],
    correctIndex: 1,
    explanation:
      "Driving 40 km/h or more over on roads under 80 km/h, or 50 km/h or more over anywhere, is treated as stunt driving.",
    source: LOSE_SRC,
  }),
  rule(30, {
    prompt: "Failing to stop for a police officer results in a licence suspension of at least:",
    options: ["30 days", "6 months", "One year", "Five years"],
    correctIndex: 3,
    explanation: "Failing to stop for police brings a minimum five-year suspension.",
    source: LOSE_SRC,
  }),
  rule(31, {
    prompt: "A novice driver convicted of breaking a G1 or G2 licence condition faces:",
    options: [
      "A warning letter only",
      "Demerit points only",
      "A 30-day suspension for a first violation, with escalating sanctions for repeats",
      "Nothing, if no collision occurred",
    ],
    correctIndex: 2,
    explanation:
      "Violating graduated-licensing conditions brings a 30-day suspension, and the sanctions escalate for repeat violations within five years.",
    source: LOSE_SRC,
  }),
  rule(32, {
    prompt:
      "When a police officer asks for your licence, ownership (permit) and insurance, you must:",
    options: [
      "Hand them over immediately",
      "Bring them to a police station within 24 hours",
      "Show them only if you were speeding",
      "Mail copies within seven days",
    ],
    correctIndex: 0,
    explanation: "You must produce them immediately when asked. The '24 hours' idea is a myth.",
    source: ALONG_SRC,
  }),
  // --- Sharing the road ---------------------------------------------------
  rule(33, {
    prompt:
      "You are approaching a school bus from behind and its red lights are flashing. You must stop at least how far behind it?",
    options: ["5 metres", "10 metres", "20 metres", "30 metres"],
    correctIndex: 2,
    explanation:
      "Stop at least 20 m behind, and wait until the bus moves or the lights stop flashing and the stop arm folds away.",
    source: SHARING_SRC,
  }),
  rule(34, {
    prompt:
      "On a road WITHOUT a median, a school bus ahead of you in the opposite direction has its red lights flashing. You must:",
    options: [
      "Slow down and pass carefully",
      "Stop",
      "Sound your horn and continue",
      "Continue — only vehicles behind the bus must stop",
    ],
    correctIndex: 1,
    explanation:
      "Without a median, traffic from both directions must stop for a school bus with flashing red lights.",
    source: SHARING_SRC,
  }),
  rule(35, {
    prompt:
      "On a road divided by a median, which drivers must stop for a school bus with its red lights flashing?",
    options: [
      "Only drivers approaching from behind the bus",
      "Only drivers coming from the opposite direction",
      "All drivers in both directions",
      "No one, if the median is raised",
    ],
    correctIndex: 0,
    explanation: "With a median, only vehicles approaching from the rear of the bus must stop.",
    source: SHARING_SRC,
  }),
  rule(36, {
    prompt: "A school bus has its overhead AMBER lights flashing. This means:",
    options: [
      "The bus is broken down",
      "The bus is preparing to stop — slow down and be prepared to stop",
      "You may pass the bus quickly",
      "Children are already off the bus",
    ],
    correctIndex: 1,
    explanation:
      "Flashing amber lights warn that the bus is about to stop. Slow down and prepare to stop.",
    source: SHARING_SRC,
  }),
  rule(37, {
    prompt: "Where practical, what is the minimum distance you must leave when passing a cyclist?",
    options: ["30 centimetres", "One metre", "Two metres", "Three metres"],
    correctIndex: 1,
    explanation: "Leave at least one metre when passing a cyclist, where practical.",
    source: SHARING_SRC,
  }),
  rule(38, {
    prompt:
      "An emergency vehicle is approaching with flashing red (or red and blue) lights and a siren. You must:",
    options: [
      "Speed up to get out of its way",
      "Stop immediately where you are, even in an intersection",
      "Pull to the shoulder and continue driving slowly",
      "Pull as near as practical to the right edge of the road, clear of intersections, and stop",
    ],
    correctIndex: 3,
    explanation:
      "Move to the right, clear of intersections, and stop. Do not stop on the shoulder, which emergency vehicles may use.",
    source: SITUATIONS_SRC,
  }),
  rule(39, {
    prompt:
      "It is illegal to follow within how many metres of a fire vehicle responding to an alarm?",
    options: ["50 m", "100 m", "150 m", "300 m"],
    correctIndex: 2,
    explanation: "Stay at least 150 m behind a fire vehicle responding to an alarm.",
    source: SITUATIONS_SRC,
  }),
  rule(40, {
    prompt:
      "You are on a road with two lanes in your direction and see a stopped tow truck with flashing amber lights on the shoulder. You must:",
    options: [
      "Slow down, proceed with caution, and move into the other lane if safe",
      "Stop behind the tow truck",
      "Maintain your speed and stay in your lane",
      "Sound your horn as you pass",
    ],
    correctIndex: 0,
    explanation:
      "For stopped emergency vehicles and tow trucks with flashing lights, slow down and, where there are two or more lanes, move over if it is safe.",
    source: SITUATIONS_SRC,
  }),
  rule(41, {
    prompt:
      "When a streetcar stops to let passengers on or off (with no designated passenger island), you must:",
    options: [
      "Pass on the left",
      "Stop at least 2 metres behind its rear doors",
      "Pass on the right slowly",
      "Stop 20 metres behind it",
    ],
    correctIndex: 1,
    explanation:
      "Stay at least 2 m behind the rear doors until passengers have boarded or reached the curb.",
    source: POSITIONS_SRC,
  }),
  rule(42, {
    prompt:
      "A municipal bus in a bus bay flashes its left-turn signal to show it is ready to leave. If you are approaching in the adjacent lane, you must:",
    options: [
      "Speed up and pass it",
      "Sound your horn",
      "Allow the bus to re-enter traffic",
      "Change lanes to the left only",
    ],
    correctIndex: 2,
    explanation: "You must let the bus re-enter traffic.",
    source: SHARING_SRC,
  }),
  rule(43, {
    prompt: "When following a large truck, how can you tell if the driver can see you?",
    options: [
      "If you can see the driver's face in their side mirror",
      "If you are directly behind the trailer",
      "If you flash your headlights",
      "Truck drivers can always see you",
    ],
    correctIndex: 0,
    explanation:
      "Large vehicles have big blind spots. If you cannot see the driver's face in their side mirror, they cannot see you.",
    source: SHARING_SRC,
  }),
  // --- Intersections and right-of-way --------------------------------------
  rule(44, {
    prompt:
      "At an intersection with no signs or lights, you and another vehicle arrive at the same time. Who has the right-of-way?",
    options: [
      "The vehicle on the left",
      "The vehicle on the right",
      "The larger vehicle",
      "The vehicle going straight",
    ],
    correctIndex: 1,
    explanation:
      "Yield to a vehicle that arrives first; if you arrive together, yield to the vehicle on your right.",
    source: INTERSECTION_SRC,
  }),
  rule(45, {
    prompt: "At a four-way stop, two vehicles stop at the same time. Which must yield?",
    options: [
      "The vehicle on the right yields to the one on the left",
      "The vehicle on the left yields to the one on the right",
      "The vehicle turning right yields",
      "Neither — both may proceed",
    ],
    correctIndex: 1,
    explanation:
      "The first vehicle to stop goes first. If two stop together, the one on the left yields to the one on the right.",
    source: INTERSECTION_SRC,
  }),
  rule(46, {
    prompt: "When turning left at an intersection, you must yield to:",
    options: [
      "Nobody, if your signal is on",
      "Approaching traffic and pedestrians in or approaching your path",
      "Only vehicles turning right",
      "Only pedestrians",
    ],
    correctIndex: 1,
    explanation:
      "Yield to oncoming traffic and to pedestrians. Signalling does not give you the right-of-way.",
    source: INTERSECTION_SRC,
  }),
  rule(47, {
    prompt: "When entering a road from a private driveway, you must yield to:",
    options: [
      "Vehicles on the road and pedestrians on the sidewalk",
      "Vehicles only",
      "Pedestrians only",
      "No one, if you signal",
    ],
    correctIndex: 0,
    explanation: "Yield to both road traffic and pedestrians on the sidewalk.",
    source: INTERSECTION_SRC,
  }),
  rule(48, {
    prompt: "Before entering a roundabout you should:",
    options: [
      "Speed up to merge with traffic",
      "Slow down and yield to traffic already in the roundabout",
      "Stop even if there is a gap",
      "Sound your horn",
    ],
    correctIndex: 1,
    explanation:
      "Choose your lane, slow down, yield to traffic already circulating and enter when there is a safe gap.",
    source: DIRECTIONS_SRC,
  }),
  rule(49, {
    prompt: "You miss your exit in a roundabout. You should:",
    options: [
      "Stop and reverse",
      "Exit at the next opportunity and turn around on the road",
      "Continue around the roundabout again",
      "Cut across to your exit",
    ],
    correctIndex: 2,
    explanation: "If you miss your exit, simply go around again.",
    source: DIRECTIONS_SRC,
  }),
  rule(50, {
    prompt: "While waiting in an intersection to turn left, your front wheels should be:",
    options: [
      "Turned left so you are ready",
      "Pointing straight ahead",
      "Turned right",
      "It doesn't matter",
    ],
    correctIndex: 1,
    explanation:
      "Keep your wheels straight. If you are hit from behind with your wheels turned, you could be pushed into oncoming traffic.",
    source: DIRECTIONS_SRC,
  }),
  // --- Stopping, parking and turning --------------------------------------
  rule(51, {
    prompt:
      "When a train is coming at a railway crossing, you must stop at least how far from the nearest rail or gate?",
    options: ["1 metre", "5 metres", "15 metres", "30 metres"],
    correctIndex: 1,
    explanation:
      "Stop at least 5 m from the nearest rail or gate. A train can need up to 2 km to stop.",
    source: STOPPING_SRC,
  }),
  rule(52, {
    prompt: "You must not park within how many metres of a fire hydrant?",
    options: ["1 metre", "3 metres", "6 metres", "9 metres"],
    correctIndex: 1,
    explanation: "Do not park within 3 m of a fire hydrant.",
    source: PARKING_SRC,
  }),
  rule(53, {
    prompt:
      "You must not park within how many metres of an intersection controlled by traffic lights?",
    options: ["6 metres", "9 metres", "15 metres", "30 metres"],
    correctIndex: 2,
    explanation:
      "Stay 15 m back from a signalized intersection, and 9 m from any other intersection.",
    source: PARKING_SRC,
  }),
  rule(54, {
    prompt:
      "You must not park within how many metres of the nearest rail of a level railway crossing?",
    options: ["5 metres", "9 metres", "15 metres", "50 metres"],
    correctIndex: 2,
    explanation: "Do not park within 15 m of the nearest rail of a level crossing.",
    source: PARKING_SRC,
  }),
  rule(55, {
    prompt: "When parking facing DOWNHILL, you should turn your front wheels:",
    options: [
      "Toward the road",
      "Straight ahead",
      "Toward the curb or right shoulder",
      "Either way, if the parking brake is on",
    ],
    correctIndex: 2,
    explanation:
      "Downhill: wheels toward the curb or shoulder. Uphill with a curb: wheels toward the road. Uphill without a curb: wheels sharply right.",
    source: PARKING_SRC,
  }),
  rule(56, {
    prompt: "When parking facing UPHILL next to a curb, you should turn your front wheels:",
    options: [
      "Toward the road, so they catch the curb if the vehicle rolls back",
      "Toward the curb",
      "Straight ahead",
      "Sharply right",
    ],
    correctIndex: 0,
    explanation:
      "Turned toward the road, the back of the front tire will catch the curb if the car rolls.",
    source: PARKING_SRC,
  }),
  rule(57, {
    prompt: "Before making a U-turn, you must be able to see at least how far in both directions?",
    options: ["50 metres", "100 metres", "150 metres", "300 metres"],
    correctIndex: 2,
    explanation:
      "You need to see at least 150 m each way. Never U-turn on a curve, near a railway crossing or hilltop, or near a bridge or tunnel.",
    source: DIRECTIONS_SRC,
  }),
  // --- Speed, space, lights and emergencies -------------------------------
  rule(58, {
    prompt: "In good conditions, the minimum following distance behind the vehicle ahead is:",
    options: ["One second", "Two seconds", "One car length", "Five metres"],
    correctIndex: 1,
    explanation:
      "Keep at least two seconds behind, and more in bad weather, behind motorcycles or large trucks, or with a heavy load.",
    source: ALONG_SRC,
  }),
  rule(59, {
    prompt: "Unless another limit is posted, the maximum speed in cities, towns and villages is:",
    options: ["40 km/h", "50 km/h", "60 km/h", "80 km/h"],
    correctIndex: 1,
    explanation: "The default limit is 50 km/h in built-up areas and 80 km/h elsewhere.",
    source: ALONG_SRC,
  }),
  rule(60, {
    prompt:
      "You must switch to low-beam headlights when you are within how many metres of an oncoming vehicle?",
    options: ["60 metres", "100 metres", "150 metres", "300 metres"],
    correctIndex: 2,
    explanation:
      "Use low beams within 150 m of an oncoming vehicle, and within 60 m when following another vehicle.",
    source: WEATHER_SRC,
  }),
  rule(61, {
    prompt: "When must you turn on your headlights?",
    options: [
      "Only after dark",
      "From one-half hour before sunset to one-half hour after sunrise, and whenever visibility is poor",
      "Only on highways",
      "From sunset to sunrise only",
    ],
    correctIndex: 1,
    explanation:
      "Headlights are required from half an hour before sunset to half an hour after sunrise, and in poor visibility.",
    source: READY_SRC,
  }),
  rule(62, {
    prompt:
      "In Ontario, collisions must be reported to police when someone is injured or total property damage is more than:",
    options: ["$1,000", "$2,000", "$5,000", "$10,000"],
    correctIndex: 2,
    explanation:
      "The threshold is now $5,000 (older guides say $2,000). Below that, you still must exchange information with the other owners.",
    source: EMERGENCIES_SRC,
  }),
  rule(63, {
    prompt: "When entering a freeway, you should use the acceleration lane to:",
    options: [
      "Stop and wait for a large gap",
      "Bring your speed up to match freeway traffic before merging",
      "Pass slower vehicles on the freeway",
      "Stay below 60 km/h until you are on the freeway",
    ],
    correctIndex: 1,
    explanation:
      "Use the ramp to judge traffic and the acceleration lane to reach freeway speed, then signal and merge when safe.",
    source: FREEWAY_SRC,
  }),
  rule(64, {
    prompt: "When leaving a freeway, when should you start to slow down?",
    options: [
      "As soon as you see the exit sign",
      "While still in the right-hand driving lane",
      "Once you are in the deceleration lane",
      "Only when you reach the end of the exit ramp",
    ],
    correctIndex: 2,
    explanation:
      "Signal early, but don't slow down until you are in the deceleration lane; then reduce speed gradually to the ramp's posted speed.",
    source: FREEWAY_SRC,
  }),
  rule(65, {
    prompt: "You have just missed your exit on a freeway. What should you do?",
    options: [
      "Take the next exit",
      "Stop on the shoulder and reverse to the exit",
      "Cross the painted gore area to reach the exit",
      "Make a U-turn at the next emergency crossover",
    ],
    correctIndex: 0,
    explanation: "Never stop or reverse on a freeway. Continue to the next exit.",
    source: FREEWAY_SRC,
  }),
  rule(66, {
    prompt:
      "On Ontario freeways, a high-occupancy vehicle (HOV) lane may be used by a car carrying at least:",
    options: ["One person", "Two people", "Three people", "Four people"],
    correctIndex: 1,
    explanation:
      "HOV lanes are for vehicles with at least two occupants (plus buses, taxis, motorcycles and some others). They operate 24 hours a day, and large trucks are not permitted.",
    source: FREEWAY_SRC,
  }),
];

/**
 * Parsed at import, so a malformed question fails the build and the test suite
 * rather than reaching a student.
 */
export const g1SeedQuestions: G1SeedQuestion[] = g1SeedBankSchema.parse([...signs, ...rules]);
