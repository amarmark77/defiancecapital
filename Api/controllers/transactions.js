const Transaction = require('../models/transaction');
const { SendData, ServerError, NotFound } = require('../helpers/response');

const sortableFields = ['date', 'amount', 'category', 'createdAt'];

const getUserId = req => String(req.user?.id || req.user?._id || '');

const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseSorter = sorter => {
  const sortValue = sorter || '-date';
  const direction = sortValue.startsWith('-') ? -1 : 1;
  const field = sortValue.replace(/^-/, '');

  if (!sortableFields.includes(field)) return { date: -1, createdAt: -1 };

  return { [field]: direction, createdAt: -1 };
};

const buildQuery = (query, userId) => {
  const data = { 'user.id': userId };

  if (query.type) data.type = query.type;
  if (query.category) data.category = new RegExp(escapeRegExp(query.category), 'i');

  if (query.filter) {
    const filter = new RegExp(escapeRegExp(query.filter), 'i');
    data.$or = [{ category: filter }, { description: filter }];
  }

  if (query.from || query.to) {
    data.date = {};
    if (query.from) data.date.$gte = new Date(query.from);
    if (query.to) {
      const toDate = new Date(query.to);
      toDate.setHours(23, 59, 59, 999);
      data.date.$lte = toDate;
    }
  }

  return data;
};

const serialize = transaction => transaction.response('cp');

exports.get = async (req, res, next) => {
  try {
    const data = await Transaction.find(buildQuery(req.query, getUserId(req)), Transaction.getFields('listing'), {
      sort: parseSorter(req.query.sorter)
    });

    return next(SendData(data.map(serialize)));
  } catch (err) {
    return next(ServerError(err));
  }
};

exports.create = async (req, res, next) => {
  try {
    const data = await new Transaction({
      ...req.body,
      user: { id: getUserId(req) }
    }).save();

    return next(SendData(serialize(data)));
  } catch (err) {
    return next(ServerError(err));
  }
};

exports.getById = async (req, res, next) => {
  try {
    const data = await Transaction.findOne({ _id: req.params.id, 'user.id': getUserId(req) });
    if (!data) return next(NotFound());

    return next(SendData(serialize(data)));
  } catch (err) {
    return next(ServerError(err));
  }
};

exports.update = async (req, res, next) => {
  try {
    const data = await Transaction.findOne({ _id: req.params.id, 'user.id': getUserId(req) });
    if (!data) return next(NotFound());

    Object.assign(data, req.body);
    await data.save();

    return next(SendData(serialize(data)));
  } catch (err) {
    return next(ServerError(err));
  }
};

exports.delete = async (req, res, next) => {
  try {
    const data = await Transaction.findOneAndDelete({ _id: req.params.id, 'user.id': getUserId(req) });
    if (!data) return next(NotFound());

    return next(SendData({ message: 'Transaction deleted successfully' }));
  } catch (err) {
    return next(ServerError(err));
  }
};
