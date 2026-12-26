/** Synthetic, deterministic timetable for product demonstrations, never travel advice.
 * The same four-stop schedule is validated by tests/gtfs-fixture.cjs. */
export const fixtureDate='2026-11-12';
export const fixtureFiles:Record<string,string>={
 'routes.txt':'route_id,route_short_name,route_long_name,route_color,route_text_color\nR1,HWA,Sample campus connector,226699,FFFFFF\nR2,HWB,Sample north connector,CC5500,FFFFFF\n',
 'stops.txt':'stop_id,stop_name,stop_lat,stop_lon,wheelchair_boarding\nA,Sample origin,37.21,-80.42,1\nB,Sample midpoint,37.22,-80.42,\nC,Sample campus stop,37.23,-80.42,\nD,Sample north stop,37.24,-80.42,\n',
 'trips.txt':'route_id,service_id,trip_id,trip_headsign,shape_id\nR1,ALL,T1,Campus,S1\nR1,ALL,T1B,Campus,S1\nR2,ALL,T2,North,S2\n',
 'stop_times.txt':'trip_id,arrival_time,departure_time,stop_id,stop_sequence\nT1,09:00:00,09:00:00,A,1\nT1,09:20:00,09:20:00,B,2\nT1,09:25:00,09:25:00,C,3\nT1B,10:00:00,10:00:00,A,1\nT1B,10:20:00,10:20:00,C,2\nT2,09:32:00,09:32:00,C,1\nT2,09:42:00,09:42:00,D,2\n',
 'shapes.txt':'shape_id,shape_pt_lat,shape_pt_lon,shape_pt_sequence\nS1,37.21,-80.42,1\nS1,37.22,-80.42,2\nS1,37.23,-80.42,3\nS2,37.23,-80.42,1\nS2,37.24,-80.42,2\n',
 'calendar.txt':'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\nALL,1,1,1,1,1,1,1,20261101,20261231\n',
};
