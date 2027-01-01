-- IF NOT EXISTS: the migrator creates the schema first, for its own history table.
CREATE SCHEMA IF NOT EXISTS "cpq";
--> statement-breakpoint
CREATE TYPE "cpq"."Product" AS ENUM('mdr', 'email_security', 'human_security');--> statement-breakpoint
CREATE TYPE "cpq"."QuoteStatus" AS ENUM('draft', 'signed');--> statement-breakpoint
CREATE TABLE "cpq"."company" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"createdAt" timestamp (3) DEFAULT now() NOT NULL,
	"updatedAt" timestamp (3) DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cpq"."contract" (
	"id" text PRIMARY KEY NOT NULL,
	"quoteId" text NOT NULL,
	"companyId" text NOT NULL,
	"startDate" date NOT NULL,
	"endDate" date NOT NULL,
	"yearlyTotalCents" integer NOT NULL,
	"createdAt" timestamp (3) DEFAULT now() NOT NULL,
	"updatedAt" timestamp (3) DEFAULT now() NOT NULL,
	CONSTRAINT "contract_quoteId_key" UNIQUE("quoteId")
);
--> statement-breakpoint
CREATE TABLE "cpq"."contract_line" (
	"contractId" text NOT NULL,
	"product" "cpq"."Product" NOT NULL,
	"quantity" integer NOT NULL,
	"tierUpTo" integer NOT NULL,
	"unitPriceCents" integer NOT NULL,
	"listPriceCents" integer NOT NULL,
	CONSTRAINT "contract_line_contractId_product_pk" PRIMARY KEY("contractId","product")
);
--> statement-breakpoint
CREATE TABLE "cpq"."quote" (
	"id" text PRIMARY KEY NOT NULL,
	"companyId" text NOT NULL,
	"status" "cpq"."QuoteStatus" DEFAULT 'draft' NOT NULL,
	"yearlyTotalCents" integer NOT NULL,
	"createdAt" timestamp (3) DEFAULT now() NOT NULL,
	"updatedAt" timestamp (3) DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cpq"."quote_line" (
	"quoteId" text NOT NULL,
	"product" "cpq"."Product" NOT NULL,
	"quantity" integer NOT NULL,
	"tierUpTo" integer NOT NULL,
	"unitPriceCents" integer NOT NULL,
	"listPriceCents" integer NOT NULL,
	CONSTRAINT "quote_line_quoteId_product_pk" PRIMARY KEY("quoteId","product")
);
--> statement-breakpoint
ALTER TABLE "cpq"."contract" ADD CONSTRAINT "contract_quoteId_quote_id_fk" FOREIGN KEY ("quoteId") REFERENCES "cpq"."quote"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cpq"."contract" ADD CONSTRAINT "contract_companyId_company_id_fk" FOREIGN KEY ("companyId") REFERENCES "cpq"."company"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cpq"."contract_line" ADD CONSTRAINT "contract_line_contractId_contract_id_fk" FOREIGN KEY ("contractId") REFERENCES "cpq"."contract"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cpq"."quote" ADD CONSTRAINT "quote_companyId_company_id_fk" FOREIGN KEY ("companyId") REFERENCES "cpq"."company"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cpq"."quote_line" ADD CONSTRAINT "quote_line_quoteId_quote_id_fk" FOREIGN KEY ("quoteId") REFERENCES "cpq"."quote"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "contract_companyId_idx" ON "cpq"."contract" USING btree ("companyId");--> statement-breakpoint
CREATE INDEX "quote_companyId_idx" ON "cpq"."quote" USING btree ("companyId");