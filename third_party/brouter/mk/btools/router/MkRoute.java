package btools.router;

import java.io.File;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** A car route worked out on the device, as JSON: {pts:[[lon,lat],..], times:[s,..], turns:[[point, command, exit],..], dist, secs}. */
public final class MkRoute {

    private MkRoute() { }

    /** bearing: the car's direction (degrees), or -1. Throws with BRouter's message when there is no route. */
    public static String car(File roads, File profile, double lon1, double lat1, int bearing, double lon2, double lat2, long maxMs) {
        RoutingContext rc = new RoutingContext();
        rc.localFunction = profile.getAbsolutePath();
        rc.memoryclass = 64;
        Map<String, String> k = new HashMap<>();
        k.put("vmax", "120");
        k.put("turnInstructionMode", "9");
        rc.keyValues = k;
        if (bearing >= 0) { rc.startDirection = bearing; rc.startDirectionValid = true; }
        List<OsmNodeNamed> way = new ArrayList<>();
        way.add(at("from", lon1, lat1));
        way.add(at("to", lon2, lat2));
        RoutingEngine e = new RoutingEngine(null, null, roads, way, rc);
        e.quite = true;
        e.doRun(maxMs);
        OsmTrack t = e.getFoundTrack();
        if (e.getErrorMessage() != null || t == null) throw new IllegalStateException(e.getErrorMessage() == null ? "no route" : e.getErrorMessage());
        StringBuilder b = new StringBuilder("{\"pts\":["), s = new StringBuilder(), h = new StringBuilder();
        for (int i = 0; i < t.nodes.size(); i++) {
            OsmPathElement n = t.nodes.get(i);
            b.append(i > 0 ? "," : "").append('[').append((n.getILon() - 180000000) / 1e6).append(',').append((n.getILat() - 90000000) / 1e6).append(']');
            s.append(i > 0 ? "," : "").append(Math.round(n.getTime()));
        }
        if (t.voiceHints != null) for (VoiceHint v : t.voiceHints.list)
            h.append(h.length() > 0 ? "," : "").append('[').append(v.indexInTrack).append(',').append(v.cmd).append(',').append(Math.abs(v.roundaboutExit)).append(']');
        return b.append("],\"times\":[").append(s).append("],\"turns\":[").append(h).append("],\"dist\":").append(t.distance)
                .append(",\"secs\":").append(t.getTotalSeconds()).append('}').toString();
    }

    private static OsmNodeNamed at(String name, double lon, double lat) {
        OsmNodeNamed n = new OsmNodeNamed();
        n.name = name;
        n.ilon = (int) Math.round((lon + 180) * 1e6);
        n.ilat = (int) Math.round((lat + 90) * 1e6);
        return n;
    }
}
