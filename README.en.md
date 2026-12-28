[![NULL//DIVINITY · Two mechanical hands reach towards a broken city and a black hole.](media/cover.jpg)](https://null-divinity.vercel.app/)

# NULL//DIVINITY

**[Play in your browser](https://null-divinity.vercel.app/)** · [How I built it](HOW_IT_WAS_BUILT.md) · [Original prompts](PROMPTS.md) · [Reproduce the build](BUILD-PROVENANCE.md)

Your wristwatch reads **7,429**. That's how many times you've destroyed this universe. Later, the very same digits count the families you can still save.

I built a first-person game about what keeps moving when you stop time. You can fly under the hanging city of Vesper, grip a ship as it comes apart, or put a planet back into orbit. One of my favourite things to do is much smaller. Find the tug at Pelagos and tap a rhythm on the glass. Watch the engineer's lamp.

## First flight

Use a browser with hardware acceleration and WebGL 2. Headphones help with the clock and incoming fire. Expect bright flashes, spinning structures and rapid motion. No account or installation is needed.

1. **Click to awaken.** Hold **G** to fly towards the objective. Release it at the stellar seed and press **E** when the absorb prompt appears.
2. **Press 1** to enter the Past. Keep the same point in view as the city changes. Hold **G** again and use **E** at the circuit. Five shelters light up and a shield in another age loses power.
3. **At the wheel**, cut the mirror cable in the Past. Switch to the Present with **2** to catch the mirror. Match the dock's motion before letting go.
4. **Take a detour.** While time is running, hold **I** to raise the watch. Tap **F**. The gold hand stops. The suit hand keeps going.

<details>
<summary>Watch the change at Vesper · 3.6 seconds of gameplay, silent loop</summary>

![The pilot changes the age of Vesper. A gold wave passes under the inverted city.](media/vesper.webp)

This excerpt is from the gameplay reveal at 00:10.60. The capture uses the game's cinematic view with the HUD hidden. The live game starts with guidance enabled.

</details>

## Six voyages inside a fifteen-chapter campaign

| Place | What you'll do | Where the rule lives |
| --- | --- | --- |
| The Tidal Refuge | Spin a city until the people on its rim feel their weight again. | [Rotating frame](src/voyage/pelagos/frame.ts) |
| The Hollow Saint | Catch a returning sound wave and pluck a nerve in the wall of a ship. | [Reflected waves](src/voyage/pellicle/frame.ts) |
| The Exodus | Split 2,048 skiffs around a column of fire, then rewind the wreck of one named Aster. | [Fleet](src/voyage/shoal/fleet.ts) |
| A World in a Drop | Tow Ione, release it, then burn near the high point of its orbit. | [Orbital solver](src/voyage/vespers/kepler.ts) |
| The Palimpsest | Fly two paths. Catch the moment when echoes of your earlier flights cross. | [Recorded gestures](src/voyage/parallax/track.ts) |
| The Photon Sea | Separate two clocks by 2.34 seconds. Aim at the image arriving late from a skiff. | [Clocks and signal delay](src/voyage/umbra/gravity.ts) |

| Under the visor | Out on the ice |
| --- | --- |
| [![Raised wrist and the 7,429 counter](media/watch.jpg)](media/watch.jpg) | [![The evacuation splits around a plasma column](media/exodus.jpg)](media/exodus.jpg) |
| **Ione above the sun** | **The Custodian in the Future** |
| [![A tether changes a planet's orbit](media/ione.jpg)](media/ione.jpg) | [![Lance fire strikes the Custodian](media/custodian.jpg)](media/custodian.jpg) |

[Read the full route, combat rules, optional discoveries and ending](AUDIT-GAMEPLAY.md) · [Explore the rendering, animation and sound](AUDIT-RENDERING.md)

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Look, fly, change altitude | Mouse or arrows · WASD · Space up · C or Ctrl down |
| Boost, follow, coast | Shift · hold G · hold B, with J or N to roll |
| Fire or return fire | Left click or Z fires · right click or X intercepts a bolt |
| Move matter | Hold right click or X to grip, release to throw · E to use or absorb |
| Change age after the seed | Q cycles · 1 Past · 2 Present · 3 Future |
| Change local time | F toggles stasis · hold R to reverse · hold T to accelerate |
| Read the watch, hide HUD, open guide | Hold I · V · P or H |

Touch controls, standard gamepads and a tracked WebXR controller path are included. Headset mode requires a compatible secure session and hardware. My release tests used desktop Chromium and simulated controller poses. I haven't verified physical headset performance. Use **P** for chapter bookmarks, motion reduction, rendering detail and audio. Bookmarks restore chapter entrances on the same browser. Storage restrictions can limit them to the current tab.

## Run it locally

The build uses Node.js and npm. I verified Linux with Node **24.22.3** and npm **11.19.1**. Python 3 serves the optional local site.

```sh
npm ci
npm test
npm run build
npm start
```

Open [localhost:3000](http://localhost:3000/). The supplied start script listens on all interfaces. For loopback only, use `python3 -m http.server 3000 --bind 127.0.0.1 --directory dist` in place of `npm start`. You can also open the generated `NULL-DIVINITY.html` offline. Both targets include their third-party notices.

For local iteration, `npm run dev` builds a diagnostic version once and serves it on [localhost:4173](http://127.0.0.1:4173/). Restart it to pick up edits. Use `npm run build` for release output. To compare the untouched release with the packaged references, run `sha256sum --check release.sha256`. See [build provenance](BUILD-PROVENANCE.md) for the two Pelagos renderer revisions.

## How the pieces fit

1. **Input and time** · [Controls](src/input.ts) feed the [flight stepper](src/flight.ts). The suit advances in increments of at most 10 ms. A second clock can run backwards. [History](src/history.ts) records a bounded set of reversible objects. Completed objectives survive the rewind.
2. **Space and consequences** · [Game](src/game.ts) owns the home route. A [crossing](src/voyage/crossing.ts) transfers control to a voyage with its own coordinate scale and rules. [Contact](src/contact.ts) and [projectile trajectories](src/trajectory.ts) use a separate collision representation so a culled plate can still block a shot.
3. **Drawing** · [Three.js and WebGL 2](src/view.ts) render the selected age. During a fracture two views of the same position meet across the [moving seam](src/shaders/fracture.frag). The hands draw over it. The [quality controller](src/resolution.ts) adjusts resolution and geometry separately.
4. **Sound and touch** · The [mixer](src/audio.ts) places cues relative to the helmet. Two [clock mechanisms](src/chronometry.ts) can tick at different rates. The [headset path](src/headset.ts) shares one simulation across both eyes.

## Try to break a rule

```sh
# Rehearse the full route, including the optional paper bird, with a scripted pilot
VISIT=1 OUT=flight.json ./node_modules/.bin/tsx tools/odyssey.ts 60
```

The pilot runs without graphics and supplies ordinary control actions. It asserts that the game reaches the coda, visits all six voyages, saves all 2,048 skiffs and returns the paper bird. The number 60 selects a simulation cadence. It says nothing about the speed of your GPU.

A good first experiment is to change the shot history in [trajectory.ts](src/trajectory.ts). Fire from two places and rewind. Should the Custodian still know both places? I chose yes. That decision matters more than another damage multiplier.

## Credits and scope

I directed the project with **Astra 6.3 in Codex**, including parallel work on gameplay and testing. The [development record](HOW_IT_WAS_BUILT.md) separates the brief from the implementation. See [media credits and usage](MEDIA.md), [third-party licenses](THIRD-PARTY-NOTICES.txt) and the code license in [LICENSE](LICENSE).
