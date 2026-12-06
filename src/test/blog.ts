export const BLOG_SQL = `
CREATE TABLE users (
  id integer PRIMARY KEY,
  email varchar(255) NOT NULL,
  display_name text,
  created_at timestamptz NOT NULL
);

CREATE TABLE posts (
  id integer PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id),
  title text NOT NULL,
  body text,
  created_at timestamptz NOT NULL
);

CREATE TABLE post_tags (
  post_id integer NOT NULL REFERENCES posts (id),
  tag_id integer NOT NULL REFERENCES tags (id),
  PRIMARY KEY (post_id, tag_id)
);

CREATE TABLE tags (
  id integer PRIMARY KEY,
  name text NOT NULL
);
`;

export const BLOG_JSON = {
  name: "blog",
  tables: [
    {
      name: "users",
      columns: [
        { name: "id", type: "integer", primaryKey: true, nullable: false },
        { name: "email", type: "varchar(255)", nullable: false },
        { name: "display_name", type: "text", nullable: true },
        { name: "created_at", type: "timestamptz", nullable: false },
      ],
    },
    {
      name: "posts",
      columns: [
        { name: "id", type: "integer", primaryKey: true, nullable: false },
        {
          name: "user_id",
          type: "integer",
          nullable: false,
          foreignKey: { table: "users", column: "id" },
        },
        { name: "title", type: "text", nullable: false },
        { name: "body", type: "text", nullable: true },
        { name: "created_at", type: "timestamptz", nullable: false },
      ],
    },
    {
      name: "post_tags",
      columns: [
        {
          name: "post_id",
          type: "integer",
          nullable: false,
          primaryKey: true,
          foreignKey: { table: "posts", column: "id" },
        },
        {
          name: "tag_id",
          type: "integer",
          nullable: false,
          primaryKey: true,
          foreignKey: { table: "tags", column: "id" },
        },
      ],
    },
    {
      name: "tags",
      columns: [
        { name: "id", type: "integer", primaryKey: true, nullable: false },
        { name: "name", type: "text", nullable: false },
      ],
    },
  ],
};
