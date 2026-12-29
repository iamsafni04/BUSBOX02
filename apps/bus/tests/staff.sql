-- Local fixtures only. A real Auth identity cannot be created by this trigger in production.
INSERT INTO bus_staff(operator_id,profile_id,employee,name,nic,phone,email,enabled)
 SELECT operator_id,id,'CON-'||lpad(n::text,3,'0'),display_name,
 '0000'||lpad(n::text,8,'0'),'000'||lpad(n::text,7,'0'),'staff'||n||'@example.test',active
 FROM (SELECT c.operator_id,p.id,p.display_name,p.active,row_number() OVER(ORDER BY p.id) n
 FROM bus_depot_conductors c JOIN profiles p ON p.id=c.conductor_id) x;
CREATE FUNCTION local_staff_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 NEW.profile_id:=gen_random_uuid();
 INSERT INTO public.profiles VALUES(NEW.profile_id,NEW.name,'CONDUCTOR',true);
 INSERT INTO public.bus_depot_conductors VALUES(NEW.operator_id,NEW.profile_id);
 RETURN NEW;
END $$;
CREATE TRIGGER local_identity BEFORE INSERT ON bus_staff FOR EACH ROW EXECUTE FUNCTION local_staff_identity();
