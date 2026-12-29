-- Reference only. No inserts. Confirm current validity with SLTB before import.
-- Asia/Colombo local times. Weekday groups follow the NTC EX-1-1 timetable.
SELECT 'SLTB' AS operator, 'EX-1-1' AS route_number, s.*,
  'https://ntc.gov.lk/timetable/Matara%20-%20Maharagama%20Panal.pdf' AS source_url
FROM (VALUES
  ('Matara','Maharagama','Mon-Sun',time '04:00',time '05:45'),
  ('Maharagama','Matara','Sun-Thu',time '04:30',time '06:15'),
  ('Maharagama','Matara','Fri-Sat',time '04:20',time '06:05')
) AS s(origin,destination,days,departure_local,arrival_local);
