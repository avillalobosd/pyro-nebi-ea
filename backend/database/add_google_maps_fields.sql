ALTER TABLE contracts 
ADD COLUMN google_maps_link TEXT NULL,
ADD COLUMN is_location_confirmed BOOLEAN DEFAULT FALSE;
