-- Local fixture only. staff.sql supplies practice profiles and depot links.
-- Keep manually entered staff and their existing trip assignments intact.
WITH names AS (
  SELECT
    ARRAY['Amal','Kavin','Kasun','Farhan','Tharindu','Arun','Nadeesha','Dilshan','Ayesha','Isuru','Sajith'] AS given,
    ARRAY['Perera','Tharmalingam','Jayawardena','Nazeer','Wijesinghe','Selvarajah','Fernando','Silva','Farook','Bandara','Mendis'] AS family
), samples AS (
  SELECT operator_id, code,
    (ascii(left(code, 1)) - 65) * 26 + ascii(substr(code, 2, 1)) - 65 AS prefix,
    row_number() OVER (ORDER BY code)::integer - 1 AS row_index
  FROM public.bus_depots
  WHERE code ~ '^[A-Z]{2,3}$'
), numbered AS (
  SELECT *, CASE WHEN length(code)=3
    THEN 676 + prefix * 26 + ascii(right(code, 1)) - 65 ELSE prefix END AS serial
  FROM samples
), staff AS (
  SELECT operator_id,
    'CON-8' || lpad(serial::text, 5, '0') AS employee,
    given[(row_index % cardinality(given)) + 1] || ' ' ||
      family[(row_index / cardinality(given)) % cardinality(family) + 1] AS name,
    '1998000' || lpad(serial::text, 5, '0') AS nic,
    '07700' || lpad(serial::text, 5, '0') AS phone,
    'practice.conductor.' || lower(code) || '@example.test' AS email
  FROM numbered CROSS JOIN names
)
INSERT INTO public.bus_staff(operator_id,employee,name,nic,phone,email)
SELECT s.operator_id,s.employee,s.name,s.nic,s.phone,s.email
FROM staff s
WHERE NOT EXISTS (
  SELECT 1 FROM public.bus_staff current_staff
  WHERE current_staff.email=s.email OR current_staff.nic=s.nic
     OR (current_staff.operator_id=s.operator_id AND current_staff.employee=s.employee)
);
