const transactionFields = {
  type: { type: 'string', enum: ['income', 'expense'] },
  amount: { type: 'number', exclusiveMinimum: 0 },
  category: { type: 'string', minLength: 1, maxLength: 80, isNotEmpty: true },
  date: { type: 'string', format: 'date' },
  description: { type: 'string', maxLength: 200 }
};

module.exports = {
  createTransaction: {
    $id: 'createTransaction',
    type: 'object',
    properties: transactionFields,
    required: ['type', 'amount', 'category', 'date'],
    additionalProperties: false
  },
  updateTransaction: {
    $id: 'updateTransaction',
    type: 'object',
    properties: transactionFields,
    additionalProperties: false
  }
};
