-- Daily totals only. Nothing here can be traced to a person.
CREATE TABLE visits (day TEXT NOT NULL, source TEXT NOT NULL, country TEXT NOT NULL, device TEXT NOT NULL, first INTEGER NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (day, source, country, device, first));
