const supertest = require('supertest');

const app = require('../app');
const db = require('../db/connect-test');

const agent = supertest.agent(app);

jest.mock('../helpers/secrets.js');

beforeAll(async () => await db.connect());
beforeEach(async () => await db.clear());
afterEach(async () => await jest.clearAllMocks());
afterAll(async () => await db.close());

describe('Transactions API', () => {
  test('creates, lists, updates, and deletes a transaction for the authenticated user', () => {
    let transactionId;

    return agent
      .post('/transactions')
      .send({
        type: 'income',
        amount: 2500,
        category: 'Salary',
        date: '2026-08-14',
        description: 'Monthly salary'
      })
      .expect(200)
      .then(res => {
        transactionId = res.body._id;
        expect(res.body).toStrictEqual({
          _id: expect.any(String),
          type: 'income',
          amount: 2500,
          category: 'Salary',
          date: expect.any(String),
          description: 'Monthly salary',
          user: { id: '1' },
          createdAt: expect.any(String),
          updatedAt: expect.any(String)
        });
      })
      .then(() => agent.get('/transactions?sorter=date').expect(200))
      .then(res =>
        expect(res.body).toStrictEqual([
          {
            _id: transactionId,
            type: 'income',
            amount: 2500,
            category: 'Salary',
            date: expect.any(String),
            description: 'Monthly salary',
            user: { id: '1' },
            createdAt: expect.any(String),
            updatedAt: expect.any(String)
          }
        ])
      )
      .then(() =>
        agent.patch(`/transactions/${transactionId}`).send({ amount: 2750, description: 'Updated salary' }).expect(200)
      )
      .then(res =>
        expect(res.body).toStrictEqual({
          _id: transactionId,
          type: 'income',
          amount: 2750,
          category: 'Salary',
          date: expect.any(String),
          description: 'Updated salary',
          user: { id: '1' },
          createdAt: expect.any(String),
          updatedAt: expect.any(String)
        })
      )
      .then(() => agent.delete(`/transactions/${transactionId}`).expect(200))
      .then(res => expect(res.body).toStrictEqual({ message: 'Transaction deleted successfully' }))
      .then(() => agent.get('/transactions').expect(200))
      .then(res => expect(res.body).toStrictEqual([]));
  });

  test('rejects a transaction with a negative amount', () =>
    agent
      .post('/transactions')
      .send({
        type: 'expense',
        amount: -1,
        category: 'Groceries',
        date: '2026-08-14'
      })
      .expect(400)
      .then(res =>
        expect(res.body).toStrictEqual({
          error: 200,
          message: 'Validation error',
          data: '/amount'
        })
      ));
});
