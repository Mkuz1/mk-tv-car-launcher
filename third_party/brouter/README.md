Offline routes for the car launcher: BRouter (https://github.com/abrensch/brouter, MIT, commit a53f122),
the modules util, codec, mapaccess, expressions and core, in `src/` (changed only: `new Comparator<>() {` names its type, for Java 8; and in `RoutingEngine` a start or destination on roads not joined to the rest, like a mall's car park, is moved to the next road up to 40 times, not 5). `mk/` holds our one class on top.
The profile and lookups.dat it needs are in `car/assets/map/`. Compiled into the car app only (build.sh).
To update: copy the same modules again and check that lookups.dat still matches the road data (maps.yml).
