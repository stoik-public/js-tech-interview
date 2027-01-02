import { Module } from '@nestjs/common';

import { CompanyRepository } from 'src/cpq/domain/ports/company-repository.port';
import { ContractRepository } from 'src/cpq/domain/ports/contract-repository.port';
import { CpqQueries } from 'src/cpq/domain/ports/cpq-queries.port';
import { QuoteRepository } from 'src/cpq/domain/ports/quote-repository.port';
import { DrizzleCompanyRepository } from 'src/cpq/infra/adapters/company-repository.drizzle';
import { DrizzleContractRepository } from 'src/cpq/infra/adapters/contract-repository.drizzle';
import { DrizzleCpqQueries } from 'src/cpq/infra/adapters/cpq-queries.drizzle';
import { DrizzleQuoteRepository } from 'src/cpq/infra/adapters/quote-repository.drizzle';
import { HttpCreateQuoteController } from 'src/cpq/use-cases/create-quote/controller.http';
import { CreateQuoteUseCase } from 'src/cpq/use-cases/create-quote/use-case';
import { HttpGetContractController } from 'src/cpq/use-cases/get-contract/controller.http';
import { HttpGetPriceBookController } from 'src/cpq/use-cases/get-price-book/controller.http';
import { HttpGetQuoteController } from 'src/cpq/use-cases/get-quote/controller.http';
import { HttpListContractsController } from 'src/cpq/use-cases/list-contracts/controller.http';
import { HttpListQuotesController } from 'src/cpq/use-cases/list-quotes/controller.http';
import { HttpSignQuoteController } from 'src/cpq/use-cases/sign-quote/controller.http';
import { SignQuoteUseCase } from 'src/cpq/use-cases/sign-quote/use-case';
import { HttpUpdateQuoteController } from 'src/cpq/use-cases/update-quote/controller.http';
import { UpdateQuoteUseCase } from 'src/cpq/use-cases/update-quote/use-case';

/** Quotes of security products, the price book they are priced from, and the contracts they become. */
@Module({
  controllers: [
    HttpGetPriceBookController,
    HttpListQuotesController,
    HttpCreateQuoteController,
    HttpGetQuoteController,
    HttpUpdateQuoteController,
    HttpSignQuoteController,
    HttpListContractsController,
    HttpGetContractController,
  ],
  providers: [
    { provide: CompanyRepository, useClass: DrizzleCompanyRepository },
    { provide: QuoteRepository, useClass: DrizzleQuoteRepository },
    { provide: ContractRepository, useClass: DrizzleContractRepository },
    { provide: CpqQueries, useClass: DrizzleCpqQueries },
    CreateQuoteUseCase,
    UpdateQuoteUseCase,
    SignQuoteUseCase,
  ],
})
export class CpqModule {}
