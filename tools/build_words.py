"""Writes data/words.js: key terms for the Words screen.
Definitions are AI-written study aids (NOT official). Each term has a regex used to find the
official questions that contain it; only terms found in at least MIN questions are kept."""
import json, os, re
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '..')
MIN = 5
W = [
# term, regex (case-insensitive, matched on question text + options), definition
("Lane", r"\blanes?\b", "A strip of the road wide enough for one line of vehicles, usually marked with lines."),
("Roadway", r"\broadways?\b", "The part of the road meant for vehicles to drive on (not the sidewalk or the shoulder)."),
("Urban road", r"\burban road", "A road inside a city, town or other built-up area."),
("Inter-urban road", r"\binter[- ]?urban|\bnon[- ]urban", "A road outside built-up areas, between towns."),
("Freeway (motorway)", r"\bfreeways?\b|\bmotorways?\b", "A fast road with separated directions and no crossroads; you join and leave it only at interchanges."),
("Intersection", r"\bintersections?\b", "A place where two or more roads meet or cross."),
("Junction", r"\bjunctions?\b", "A place where roads meet, for example a T-junction where a side road joins."),
("Roundabout", r"\broundabouts?\b", "A circular intersection where traffic goes around a central island."),
("Hard shoulder", r"\bshoulders?\b", "The strip at the edge of the road outside the driving lanes, mainly for emergencies."),
("Sidewalk (pavement)", r"\bsidewalks?\b|\bpavements?\b", "The raised path next to the road for pedestrians."),
("Curb (kerb)", r"\bcurbs?(stones?)?\b|\bkerbs?\b|\bcurbstones?\b", "The raised edge between the road and the sidewalk."),
("Traffic island", r"\btraffic islands?\b", "A raised or marked area in the road that separates or guides traffic. You may not drive over it."),
("Level crossing", r"\blevel[- ]crossings?\b|\brailway crossings?\b", "A place where a road crosses railway tracks at the same level."),
("Pedestrian crossing", r"\bpedestrian crossings?\b|\bzebra", "A marked place (white stripes) where pedestrians cross the road."),
("One-way street", r"\bone[- ]way\b", "A road where traffic may move in one direction only."),
("Two-way traffic", r"\btwo[- ]way\b", "Traffic moving in both directions on the same road."),
("Dead end (cul-de-sac)", r"\bdead[- ]end|\bcul[- ]de[- ]sac|\bno through road", "A road closed at one end, with no way through."),
("Ascent / descent", r"\bascents?\b|\bdescents?\b|\bslopes?\b|\buphill|\bdownhill|\bgradient", "Ascent: the road goes up. Descent: the road goes down. A steep descent needs a low gear and careful braking."),
("Curve (bend)", r"\bcurves?\b|\bbends?\b", "A place where the road turns. Slow down before it, not inside it."),
("Stop line", r"\bstop lines?\b", "A solid white line across the lane where you stop when you must stop."),
("Continuous line", r"\bcontinuous (white |separation )?lines?\b|\bunbroken\b", "A solid line on the road. In general you may not cross it."),
("Broken line", r"\bbroken (white )?lines?\b|\bdashed\b", "A dashed line on the road. In general you may cross it when it is safe."),
("Right-of-way", r"\bright[- ]of[- ]way\b", "The right to go first. The other road users must let you pass."),
("Give way (yield)", r"\bgive way\b|\byield", "Let other road users go first, and wait until it is safe."),
("Overtaking", r"\bovertak", "Passing a vehicle that is moving in the same direction as you."),
("U-turn", r"\bu[- ]?turns?\b", "Turning around to drive back in the opposite direction."),
("Reversing", r"\brevers(e|ing)\b|\bbackwards\b", "Driving backwards."),
("Stopping", r"\bstopping\b", "Bringing the vehicle to a halt for a short time, for example to let a passenger out."),
("Parking", r"\bpark(ed|ing)?\b", "Leaving the vehicle standing, usually for longer than needed to pick up or let out passengers."),
("Speed limit", r"\bspeed limits?\b|\bpermitted speed|\bmaximum speed", "The highest speed allowed on a road. You must also drive slower when conditions require it."),
("Traffic light", r"\btraffic lights?\b", "Coloured lights that control when traffic may go at an intersection or crossing."),
("Flashing yellow light", r"\b(flashing|blinking) yellow", "A yellow light that blinks on and off. It means: be careful and follow the signs and the rules of right-of-way."),
("New driver", r"\bnew drivers?\b", "A driver in the first period after getting a licence. New drivers have extra rules, which appear in the questions."),
("Escort (accompanying driver)", r"\bescort|\baccompan", "An experienced driver who sits next to a new driver. The conditions for who may escort are in the questions."),
("Driving licence", r"\bdriv(ing|er'?s|ers)'? licen[cs]e|\blicen[cs]e to drive", "The document that allows a person to drive a certain class of vehicle."),
("Vehicle licence (registration)", r"\bvehicle licen[cs]e|\bregistration", "The document that shows the vehicle is registered and allowed on the road."),
("Insurance", r"\binsurance", "A policy that pays for damage or injury caused by the vehicle. Driving without it is not allowed."),
("Gear", r"\bgears?\b|\bgearbox", "The setting of the transmission. Low gears give more power and engine braking; high gears are for higher speeds."),
("Clutch", r"\bclutch", "The pedal (in a manual car) that disconnects the engine from the wheels so you can change gear."),
("Handbrake (parking brake)", r"\bhand[- ]?brake|\bparking brake|\bauxiliary brake", "The brake you use to hold the car still when it is parked."),
("Engine braking", r"\bengine brak", "Slowing the vehicle by using a lower gear, without the brake pedal."),
("Tyre pressure", r"\b(tyre|tire|air) pressure", "How much air is inside a tyre. Wrong pressure hurts grip, braking and fuel use."),
("Steering wheel", r"\bsteering", "The wheel the driver turns to change direction."),
("High beam", r"\bhigh[- ]beams?\b|\bmain beam", "The strong, long-reaching headlight setting. Switch it off when it may dazzle other drivers."),
("Low beam", r"\blow[- ]beams?\b|\bdipped", "The normal headlight setting that lights the road without dazzling others."),
("Fog lights", r"\bfog (lights?|lamps?)", "Special lights for fog or very poor visibility."),
("Indicator (turn signal)", r"\bindicators?\b|\bturn signals?\b|\bwinkers?\b|\bblinkers?\b", "The blinking light that shows which way you are about to turn or move."),
("Windshield (windscreen)", r"\bwindshields?\b|\bwindscreens?\b", "The front glass of the vehicle."),
("Exhaust (emissions)", r"\bexhaust|\bemissions?\b|\bpollut", "The gases that leave the engine through the exhaust pipe."),
("Seat belt", r"\bseat[- ]?belts?\b|\bsafety belts?\b", "The belt that holds a person in the seat in a crash."),
("Airbag", r"\bair[- ]?bags?\b", "A bag that fills with air instantly in a crash to protect the people inside."),
("Following distance", r"\b(safe|safety|following|keeping a?) distance|\bdistance (from|between) (the )?vehicles?", "The space you keep from the vehicle in front, so you can stop in time."),
("Braking distance", r"\bbraking distance", "The distance the vehicle travels from the moment the brakes work until it stops."),
("Stopping distance", r"\bstopping distance", "Reaction distance plus braking distance: the total distance needed to stop."),
("Blind spot", r"\bblind spots?\b|\bdead spots?\b", "An area around the vehicle that you cannot see in the mirrors. Turn your head to check it."),
("Skid", r"\bskid", "When the tyres lose grip and the vehicle slides."),
("Visibility", r"\bvisibility\b|\bfield of vision\b", "How far and how clearly you can see the road ahead."),
("Fatigue", r"\bfatigue|\btired", "Being tired. It slows your reactions and can make you fall asleep while driving."),
("Alcohol", r"\balcohol", "Drinking alcohol slows reactions and hurts judgement. There are strict limits for drivers."),
("Public transport (public vehicle)", r"\bpublic transport|\bpublic vehicles?\b", "Buses, taxis and other vehicles that carry passengers for payment."),
("Bus lane", r"\bbus lanes?\b|\bpublic transport lane", "A lane reserved for buses and other permitted vehicles."),
("Commercial vehicle", r"\bcommercial vehicles?\b", "A vehicle used mainly to carry goods."),
("Emergency vehicle", r"\bemergency vehicles?\b|\bambulances?\b|\bfire engines?\b|\bfire truck", "Ambulance, fire engine or police vehicle. When it uses its siren and lights, give it way."),
("Trailer (towing)", r"\btrailers?\b|\btow(ing|ed)?\b", "A vehicle without an engine pulled by another vehicle."),
("Load (cargo)", r"\bcargo\b|\bloads?\b", "The goods a vehicle carries."),
("Tractor", r"\btractors?\b", "A slow, heavy work vehicle used on farms and building sites."),
("Road works", r"\broad[- ]?works?\b", "A place where the road is being built or repaired. Slow down and follow the signs."),
]
src = open(os.path.join(R, 'data/questions.js'), encoding='utf-8').read()
Q = json.loads(src[src.index('['):src.rindex(']') + 1])
out = []
for term, rx, d in W:
    c = re.compile(rx, re.I)
    ids = [q['id'] for q in Q if c.search(q['text'] + ' ' + ' '.join(q['options']))]
    if len(ids) < MIN: print('dropped (rare):', term, len(ids)); continue
    out.append({'term': term, 're': rx, 'def': d, 'n': len(ids)})
out.sort(key=lambda w: w['term'].lower())
open(os.path.join(R, 'data/words.js'), 'w', encoding='utf-8').write(
    '// Key terms. Definitions are AI-written study aids (NOT official). Built by tools/build_words.py\n'
    'window.WORDS = ' + json.dumps(out, ensure_ascii=False, indent=0) + ';\n')
print(len(out), 'terms written')
