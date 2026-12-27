-- Install the Bus Management stop catalogue independently of depot onboarding.
-- Corridor candidates come from road geography and need service-level verification.
BEGIN;
CREATE TABLE IF NOT EXISTS public.bus_stop_reference_v1 (
  route_number text NOT NULL,
  route_from text NOT NULL,
  route_to text NOT NULL,
  position integer NOT NULL CHECK (position > 0),
  stop_name text NOT NULL,
  evidence text NOT NULL CHECK (evidence IN ('PUBLISHED_ENDPOINT','HISTORICAL_TIMING_POINT','CORRIDOR_CANDIDATE')),
  route_source text NOT NULL,
  stop_source text NOT NULL,
  PRIMARY KEY (route_number, route_from, route_to, position)
);
ALTER TABLE public.bus_stop_reference_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bus_stop_reference_v1 FROM PUBLIC, anon, authenticated;

WITH corridors(route_number, route_from, route_to, points, intermediate_evidence, route_source, stop_source) AS (
  VALUES
    ('1', 'Colombo', 'Kandy',
     ARRAY['Colombo','Warakapola','Kegalle','Mawanella','Kadugannawa','Kandy'],
     'CORRIDOR_CANDIDATE',
     'https://ntc.gov.lk/corporate/pdf/2023/statistics_Report/Stat_2023_EN.pdf#page=195',
     'https://vrkandy.gov.lk/en-us/locations/69-kadugannawa-pass-viewpoint'),
    ('48-1', 'Colombo', 'Batticaloa',
     ARRAY['Colombo','Kurunegala','Dambulla','Habarana','Polonnaruwa','Batticaloa'],
     'CORRIDOR_CANDIDATE',
     'https://www.ntc.gov.lk/bus_fare/2025/july/Super%20Luxury%20%28Effect%20from%202025-07-04%29.pdf#page=9',
     'https://www.uda.gov.lk/attachments/devplan_detailed/Development%20Plans%202019-2030/Batticaloa/Batticaloa2024.pdf#page=13'),
    ('49', 'Colombo', 'Trincomalee',
     ARRAY['Colombo','Kurunegala','Dambulla','Habarana','Kantale','Trincomalee'],
     'CORRIDOR_CANDIDATE',
     'https://ntc.gov.lk/corporate/pdf/2022/statistics_Report/Stat_2021_EN.pdf#page=167',
     'https://www.cabinetoffice.gov.lk/cab/index.php?Itemid=49&dID=3880&id=16&lang=en&option=com_content&view=article'),
    ('87', 'Colombo', 'Jaffna',
     ARRAY['Colombo','Puttalam','Anuradhapura','Medawachchiya','Vavuniya','Jaffna'],
     'HISTORICAL_TIMING_POINT',
     'https://ntc.gov.lk/corporate/pdf/2022/statistics_Report/Stat_2021_EN.pdf#page=167',
     'https://ntc.gov.lk/timetable/2019/87English.pdf#page=1'),
    ('EX-1-1', 'Matara', 'Maharagama',
     ARRAY['Matara','Maharagama'],
     'CORRIDOR_CANDIDATE',
     'https://ntc.gov.lk/timetable/Matara%20-%20Maharagama%20Panal.pdf',
     'https://ntc.gov.lk/timetable/Matara%20-%20Maharagama%20Panal.pdf')
)
INSERT INTO public.bus_stop_reference_v1
  (route_number, route_from, route_to, position, stop_name, evidence, route_source, stop_source)
SELECT route_number, route_from, route_to, point.position, point.name,
  CASE WHEN point.position IN (1, cardinality(points))
       THEN 'PUBLISHED_ENDPOINT' ELSE intermediate_evidence END,
  route_source,
  CASE WHEN point.position IN (1, cardinality(points))
       THEN route_source ELSE stop_source END
FROM corridors
CROSS JOIN LATERAL unnest(points) WITH ORDINALITY AS point(name, position)
ON CONFLICT DO NOTHING;
COMMIT;

SELECT route_number, route_from, route_to, position, stop_name, evidence, stop_source
FROM public.bus_stop_reference_v1
ORDER BY route_number, route_from, route_to, position;
