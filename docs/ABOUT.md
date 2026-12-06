# What this project is

3D Database Visualizer is a picture of how a database is organized. It draws each table as a box. Bigger boxes hold more rows. Lines between boxes show how tables connect. You can point at a column and see which other tables share it.

It is for people who design or change databases, and for the AI assistants they already use (Claude, Cursor, Windsurf, or VS Code). Instead of reading a long list of table names, they look at the shape of the database and spot tables that have grown large, links that are missing, or a change that would touch more than they expected.

You can also preview a proposed change before anyone applies it. New tables show up in green. Changed tables show up in amber. Nothing is written to the real database until a person decides to run that change themselves.

## What stays on your computer

The picture runs in a browser tab on your own machine. It is not a website you log into, and it does not send your database anywhere.

- It never sees the rows in your tables. It only sees the layout: table names, column names, how tables connect, and roughly how many rows each table has.
- It never sees your password or connection details. Whatever tool already talks to your database keeps doing that. This project only receives a description of the layout.
- It does not phone home. There is no analytics, no account, and no copy of your schema stored on our servers.
- The public demo uses made-up examples (a small shop, a restaurant), not anyone's real database.

When you close the AI session, the local helper that opened the picture shuts down with it.

## Who it is for

Anyone who has to explain or review a database: an engineer, a founder looking at their product's data model, or a reviewer who wants to see that a proposed change is small before it goes live.
