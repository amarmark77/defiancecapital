const mongoose = require('mongoose');
const dbFields = require('../helpers/dbFields');

const { Schema } = mongoose;

const schema = Schema(
  {
    user: {
      _id: false,
      id: {
        type: String,
        required: true,
        index: true
      }
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
      index: true
    },
    amount: {
      type: Number,
      min: 0,
      required: true
    },
    category: {
      type: String,
      trim: true,
      maxlength: 80,
      required: true,
      index: true
    },
    date: {
      type: Date,
      required: true,
      index: true
    },
    description: {
      type: String,
      trim: true,
      maxlength: 200,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

const responseFields = ['_id', 'user', 'type', 'amount', 'category', 'date', 'description', 'createdAt', 'updatedAt'];

schema.plugin(dbFields, {
  fields: {
    public: responseFields,
    listing: responseFields,
    cp: responseFields
  }
});

module.exports = mongoose.models.Transaction || mongoose.model('Transaction', schema);
