# Independent App repositories

Each App is its own repository generated from the Template, not a package in a monorepo. It owns its database, schema, migrations, backups and container image, and deploys on its own schedule. No App shares a database with another. Apps do not sync changes back from the Template after generation: an improvement to the Template reaches existing Apps only by hand.
