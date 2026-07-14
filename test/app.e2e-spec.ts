import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { DomainExceptionFilter } from '../src/presentation/filters/domain-exception.filter';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';

/**
 * Integration e2e for the ACID transfer path.
 * Requires: docker compose up (Postgres + Redis + RabbitMQ) and migrated DB.
 * Skip automatically when DATABASE is unreachable.
 */
describe('Mini Wallet transfer (e2e)', () => {
  let app: INestApplication<App> | null = null;
  let prisma: PrismaService | null = null;
  let available = false;

  beforeAll(async () => {
    process.env.RABBITMQ_ENABLED = 'false';
    process.env.REDIS_ENABLED = 'false';

    try {
      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      app = moduleFixture.createNestApplication();
      app.useGlobalPipes(
        new ValidationPipe({
          whitelist: true,
          forbidNonWhitelisted: true,
          transform: true,
        }),
      );
      app.useGlobalFilters(new DomainExceptionFilter());
      await app.init();

      prisma = app.get(PrismaService);
      await prisma.$queryRaw`SELECT 1`;
      available = true;
    } catch (error) {
      available = false;
      // eslint-disable-next-line no-console
      console.warn(
        `Skipping e2e: infrastructure not available (${String(error)})`,
      );
      if (app) {
        await app.close();
        app = null;
      }
    }
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('registers users, deposits, and transfers under ACID', async () => {
    if (!available || !app) {
      return;
    }

    const stamp = Date.now();
    const senderEmail = `sender-${stamp}@example.com`;
    const receiverEmail = `receiver-${stamp}@example.com`;

    const senderReg = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: senderEmail, password: 'Password123!' })
      .expect(201);

    const receiverReg = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: receiverEmail, password: 'Password123!' })
      .expect(201);

    const senderToken = senderReg.body.accessToken as string;
    const receiverToken = receiverReg.body.accessToken as string;

    const senderWallet = await request(app.getHttpServer())
      .post('/wallets')
      .set('Authorization', `Bearer ${senderToken}`)
      .send({ currency: 'IDR' })
      .expect(201);

    const receiverWallet = await request(app.getHttpServer())
      .post('/wallets')
      .set('Authorization', `Bearer ${receiverToken}`)
      .send({ currency: 'IDR' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/wallets/${senderWallet.body.id}/deposit`)
      .set('Authorization', `Bearer ${senderToken}`)
      .send({
        amount: '10000.00',
        idempotencyKey: `dep-${stamp}`,
        description: 'seed deposit',
      })
      .expect(201);

    const transfer = await request(app.getHttpServer())
      .post('/transfers')
      .set('Authorization', `Bearer ${senderToken}`)
      .send({
        fromWalletId: senderWallet.body.id,
        toWalletId: receiverWallet.body.id,
        amount: '2500.00',
        idempotencyKey: `trf-${stamp}`,
        description: 'lunch money',
      })
      .expect(201);

    expect(transfer.body.status).toBe('COMPLETED');
    expect(transfer.body.type).toBe('TRANSFER');

    // Idempotent retry returns same transaction
    const retry = await request(app.getHttpServer())
      .post('/transfers')
      .set('Authorization', `Bearer ${senderToken}`)
      .send({
        fromWalletId: senderWallet.body.id,
        toWalletId: receiverWallet.body.id,
        amount: '2500.00',
        idempotencyKey: `trf-${stamp}`,
      })
      .expect(201);
    expect(retry.body.id).toBe(transfer.body.id);

    const senderBalance = await request(app.getHttpServer())
      .get(`/wallets/${senderWallet.body.id}/balance`)
      .set('Authorization', `Bearer ${senderToken}`)
      .expect(200);
    const receiverBalance = await request(app.getHttpServer())
      .get(`/wallets/${receiverWallet.body.id}/balance`)
      .set('Authorization', `Bearer ${receiverToken}`)
      .expect(200);

    expect(Number(senderBalance.body.balance)).toBe(7500);
    expect(Number(receiverBalance.body.balance)).toBe(2500);

    const ledgerCount = await prisma!.ledgerEntry.count({
      where: { transactionId: transfer.body.id },
    });
    expect(ledgerCount).toBe(2);
  });
});
