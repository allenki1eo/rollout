CREATE TABLE IF NOT EXISTS races (
  date TEXT NOT NULL,
  racer TEXT NOT NULL CHECK(length(racer)=64),
  ticks INTEGER NOT NULL CHECK(ticks BETWEEN 1 AND 14400),
  PRIMARY KEY (date, racer)
);
CREATE INDEX IF NOT EXISTS fastest ON races(date,ticks,racer);
