import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "site_content" ADD COLUMN IF NOT EXISTS "about_story_quote" varchar;
    ALTER TABLE "site_content" ADD COLUMN IF NOT EXISTS "shipping_seo_title" varchar;
    ALTER TABLE "site_content" ADD COLUMN IF NOT EXISTS "shipping_seo_description" varchar;
    ALTER TABLE "site_content" ADD COLUMN IF NOT EXISTS "returns_seo_title" varchar;
    ALTER TABLE "site_content" ADD COLUMN IF NOT EXISTS "returns_seo_description" varchar;
    ALTER TABLE "_site_content_v" ADD COLUMN IF NOT EXISTS "version_about_story_quote" varchar;
    ALTER TABLE "_site_content_v" ADD COLUMN IF NOT EXISTS "version_shipping_seo_title" varchar;
    ALTER TABLE "_site_content_v" ADD COLUMN IF NOT EXISTS "version_shipping_seo_description" varchar;
    ALTER TABLE "_site_content_v" ADD COLUMN IF NOT EXISTS "version_returns_seo_title" varchar;
    ALTER TABLE "_site_content_v" ADD COLUMN IF NOT EXISTS "version_returns_seo_description" varchar;
    CREATE TABLE IF NOT EXISTS "site_content_services_steps" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "title" varchar,
      "copy" varchar
    );
    CREATE TABLE IF NOT EXISTS "site_content_services_quotes" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "handle" varchar,
      "text" varchar
    );
    CREATE TABLE IF NOT EXISTS "_site_content_v_version_services_steps" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" serial PRIMARY KEY NOT NULL,
      "title" varchar,
      "copy" varchar,
      "_uuid" varchar
    );
    CREATE TABLE IF NOT EXISTS "_site_content_v_version_services_quotes" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" serial PRIMARY KEY NOT NULL,
      "handle" varchar,
      "text" varchar,
      "_uuid" varchar
    );
    DO $$ BEGIN
      ALTER TABLE "site_content_services_steps" ADD CONSTRAINT "site_content_services_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_content"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE "site_content_services_quotes" ADD CONSTRAINT "site_content_services_quotes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_content"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE "_site_content_v_version_services_steps" ADD CONSTRAINT "_site_content_v_version_services_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_content_v"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE "_site_content_v_version_services_quotes" ADD CONSTRAINT "_site_content_v_version_services_quotes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_content_v"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;
    CREATE INDEX IF NOT EXISTS "site_content_services_steps_order_idx" ON "site_content_services_steps" USING btree ("_order");
    CREATE INDEX IF NOT EXISTS "site_content_services_steps_parent_id_idx" ON "site_content_services_steps" USING btree ("_parent_id");
    CREATE INDEX IF NOT EXISTS "site_content_services_quotes_order_idx" ON "site_content_services_quotes" USING btree ("_order");
    CREATE INDEX IF NOT EXISTS "site_content_services_quotes_parent_id_idx" ON "site_content_services_quotes" USING btree ("_parent_id");
    CREATE INDEX IF NOT EXISTS "_site_content_v_version_services_steps_order_idx" ON "_site_content_v_version_services_steps" USING btree ("_order");
    CREATE INDEX IF NOT EXISTS "_site_content_v_version_services_steps_parent_id_idx" ON "_site_content_v_version_services_steps" USING btree ("_parent_id");
    CREATE INDEX IF NOT EXISTS "_site_content_v_version_services_quotes_order_idx" ON "_site_content_v_version_services_quotes" USING btree ("_order");
    CREATE INDEX IF NOT EXISTS "_site_content_v_version_services_quotes_parent_id_idx" ON "_site_content_v_version_services_quotes" USING btree ("_parent_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS "site_content_services_steps" CASCADE;
    DROP TABLE IF EXISTS "site_content_services_quotes" CASCADE;
    DROP TABLE IF EXISTS "_site_content_v_version_services_steps" CASCADE;
    DROP TABLE IF EXISTS "_site_content_v_version_services_quotes" CASCADE;
    ALTER TABLE "_site_content_v" DROP COLUMN IF EXISTS "version_about_story_quote";
    ALTER TABLE "_site_content_v" DROP COLUMN IF EXISTS "version_shipping_seo_title";
    ALTER TABLE "_site_content_v" DROP COLUMN IF EXISTS "version_shipping_seo_description";
    ALTER TABLE "_site_content_v" DROP COLUMN IF EXISTS "version_returns_seo_title";
    ALTER TABLE "_site_content_v" DROP COLUMN IF EXISTS "version_returns_seo_description";
    ALTER TABLE "site_content" DROP COLUMN IF EXISTS "about_story_quote";
    ALTER TABLE "site_content" DROP COLUMN IF EXISTS "shipping_seo_title";
    ALTER TABLE "site_content" DROP COLUMN IF EXISTS "shipping_seo_description";
    ALTER TABLE "site_content" DROP COLUMN IF EXISTS "returns_seo_title";
    ALTER TABLE "site_content" DROP COLUMN IF EXISTS "returns_seo_description";
  `)
}
