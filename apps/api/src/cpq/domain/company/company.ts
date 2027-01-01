import { Entity } from 'src/core/domain/entity';

export type CompanyProps = { name: string; createdAt: Date };

/** The business an AE sells security products to. */
export class Company extends Entity<CompanyProps> {
  static create({ name }: { name: string }, now: Date): Company {
    return new Company({ name, createdAt: now });
  }

  static hydrate(props: CompanyProps, id: string): Company {
    return new Company(props, id);
  }
}
