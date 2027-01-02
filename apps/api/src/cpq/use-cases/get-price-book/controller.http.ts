import { Controller, Get } from '@nestjs/common';

import { currentPriceBook } from 'src/cpq/domain/price-book/pricing';

@Controller('cpq/price-book')
export class HttpGetPriceBookController {
  @Get()
  get() {
    return currentPriceBook();
  }
}
