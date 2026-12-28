CREATE TABLE "refeicoes_feitas" (
	"user_id" uuid NOT NULL,
	"data" date NOT NULL,
	"refeicao" varchar(10) NOT NULL,
	"opcao" integer,
	"observacao" varchar(300),
	"criado_em" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "refeicoes_feitas_user_id_data_refeicao_pk" PRIMARY KEY("user_id","data","refeicao")
);
--> statement-breakpoint
ALTER TABLE "refeicoes_feitas" ADD CONSTRAINT "refeicoes_feitas_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;