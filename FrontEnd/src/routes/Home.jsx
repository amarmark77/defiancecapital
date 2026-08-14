import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography
} from 'antd';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowDown,
  faArrowUp,
  faListUl,
  faPen,
  faPlus,
  faRotateLeft,
  faTrash,
  faWallet
} from '@fortawesome/free-solid-svg-icons';

import ContentPanel from '../components/core/layout/ContentPanel';
import MessageContext from '../helpers/core/MessageContext';
import Api from '../helpers/core/Api';

const { RangePicker } = DatePicker;
const { Text } = Typography;

const transactionTypes = ['income', 'expense'];
const defaultCategories = ['Salary', 'Groceries', 'Transport', 'Dining Out', 'Utilities', 'Subscriptions', 'Gift'];

const formatCurrency = value =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(value || 0);

const formatDate = value => (value ? dayjs(value).format('MMM D, YYYY') : '');

const serializeForm = data => ({
  ...data,
  date: data.date.format('YYYY-MM-DD')
});

const Home = () => {
  const { t } = useTranslation();
  const { loadingMsg, savedMsg, errorMsg } = useContext(MessageContext);
  const [form] = Form.useForm();

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filters, setFilters] = useState({});
  const [sorter, setSorter] = useState('-date');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);

  const fetchTransactions = useCallback(() => {
    const params = { sorter };

    if (filters.type) params.type = filters.type;
    if (filters.category) params.category = filters.category;
    if (filters.filter) params.filter = filters.filter;
    if (filters.dateRange?.[0]) params.from = filters.dateRange[0].format('YYYY-MM-DD');
    if (filters.dateRange?.[1]) params.to = filters.dateRange[1].format('YYYY-MM-DD');

    setLoading(true);

    return Api.get('/transactions', { params })
      .then(res => setTransactions(res.data))
      .catch(err => err.globalHandler?.())
      .finally(() => setLoading(false));
  }, [filters, sorter]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const categories = useMemo(() => {
    const transactionCategories = transactions.map(item => item.category).filter(Boolean);
    return Array.from(new Set([...defaultCategories, ...transactionCategories])).sort();
  }, [transactions]);

  const summary = useMemo(() => {
    const income = transactions
      .filter(item => item.type === 'income')
      .reduce((total, item) => total + Number(item.amount || 0), 0);
    const expenses = transactions
      .filter(item => item.type === 'expense')
      .reduce((total, item) => total + Number(item.amount || 0), 0);

    return {
      income,
      expenses,
      balance: income - expenses,
      count: transactions.length
    };
  }, [transactions]);

  const openCreateModal = () => {
    setEditingTransaction(null);
    form.resetFields();
    form.setFieldsValue({ type: 'expense', date: dayjs() });
    setModalOpen(true);
  };

  const openEditModal = record => {
    setEditingTransaction(record);
    form.setFieldsValue({
      ...record,
      date: dayjs(record.date)
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingTransaction(null);
    form.resetFields();
  };

  const saveTransaction = data => {
    const msg = loadingMsg();
    const request = editingTransaction
      ? Api.patch(`/transactions/${editingTransaction._id}`, serializeForm(data))
      : Api.post('/transactions', serializeForm(data));

    setSaving(true);

    return request
      .then(() => {
        savedMsg(msg);
        closeModal();
        return fetchTransactions();
      })
      .catch(err => errorMsg(msg, err))
      .finally(() => setSaving(false));
  };

  const deleteTransaction = record => {
    const msg = loadingMsg();

    return Api.delete(`/transactions/${record._id}`)
      .then(() => {
        savedMsg(msg);
        return fetchTransactions();
      })
      .catch(err => errorMsg(msg, err));
  };

  const resetFilters = () => {
    setFilters({});
    setSorter('-date');
  };

  const columns = [
    {
      title: t('transactions.type'),
      dataIndex: 'type',
      key: 'type',
      width: 130,
      render: value => (
        <Tag color={value === 'income' ? 'success' : 'error'} className="transaction-type-tag">
          <FontAwesomeIcon icon={value === 'income' ? faArrowUp : faArrowDown} />
          {t(`transactions.${value}`)}
        </Tag>
      )
    },
    {
      title: t('transactions.amount'),
      dataIndex: 'amount',
      key: 'amount',
      width: 140,
      render: (value, record) => (
        <Text strong type={record.type === 'expense' ? 'danger' : 'success'}>
          {formatCurrency(value)}
        </Text>
      )
    },
    {
      title: t('transactions.category'),
      dataIndex: 'category',
      key: 'category',
      width: 170
    },
    {
      title: t('transactions.date'),
      dataIndex: 'date',
      key: 'date',
      width: 150,
      render: formatDate
    },
    {
      title: t('transactions.description'),
      dataIndex: 'description',
      key: 'description',
      ellipsis: true
    },
    {
      title: t('transactions.actions'),
      key: 'actions',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button
            aria-label={t('common.edit')}
            icon={<FontAwesomeIcon icon={faPen} />}
            onClick={() => openEditModal(record)}
          />
          <Popconfirm
            title={t('common.sureToDelete')}
            okText={t('common.yes')}
            cancelText={t('common.no')}
            onConfirm={() => deleteTransaction(record)}
          >
            <Button danger aria-label={t('common.delete')} icon={<FontAwesomeIcon icon={faTrash} />} />
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <ContentPanel
      title={t('transactions.title')}
      subtitle={t('transactions.subtitle')}
      loading={false}
      titleAction={
        <Button type="primary" icon={<FontAwesomeIcon icon={faPlus} />} onClick={openCreateModal}>
          {t('transactions.add')}
        </Button>
      }
    >
      <div className="transactions-dashboard">
        <Row gutter={[16, 16]} className="summary-row">
          <Col xs={24} sm={12} xl={6}>
            <Card className="summary-card income-card">
              <Statistic title={t('transactions.income')} value={summary.income} formatter={formatCurrency} />
              <FontAwesomeIcon icon={faArrowUp} className="summary-icon" />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="summary-card expense-card">
              <Statistic title={t('transactions.expenses')} value={summary.expenses} formatter={formatCurrency} />
              <FontAwesomeIcon icon={faArrowDown} className="summary-icon" />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="summary-card balance-card">
              <Statistic title={t('transactions.balance')} value={summary.balance} formatter={formatCurrency} />
              <FontAwesomeIcon icon={faWallet} className="summary-icon" />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="summary-card count-card">
              <Statistic title={t('transactions.transactions')} value={summary.count} />
              <FontAwesomeIcon icon={faListUl} className="summary-icon" />
            </Card>
          </Col>
        </Row>

        <Card className="transactions-table-card">
          <Space className="transactions-filters" size={[12, 12]} wrap>
            <Select
              allowClear
              className="filter-control"
              placeholder={t('transactions.allTypes')}
              value={filters.type}
              options={transactionTypes.map(value => ({ value, label: t(`transactions.${value}`) }))}
              onChange={value => setFilters(prev => ({ ...prev, type: value }))}
            />
            <Select
              allowClear
              showSearch
              className="filter-control"
              placeholder={t('transactions.allCategories')}
              value={filters.category}
              options={categories.map(value => ({ value, label: value }))}
              onChange={value => setFilters(prev => ({ ...prev, category: value }))}
            />
            <RangePicker
              className="date-filter"
              value={filters.dateRange}
              onChange={value => setFilters(prev => ({ ...prev, dateRange: value }))}
            />
            <Input.Search
              allowClear
              className="search-filter"
              placeholder={t('transactions.searchPlaceholder')}
              value={filters.filter}
              onChange={event => setFilters(prev => ({ ...prev, filter: event.target.value }))}
            />
            <Select
              className="sort-control"
              value={sorter}
              options={[
                { value: '-date', label: t('transactions.sortNewest') },
                { value: 'date', label: t('transactions.sortOldest') },
                { value: '-amount', label: t('transactions.sortAmountHigh') },
                { value: 'amount', label: t('transactions.sortAmountLow') },
                { value: 'category', label: t('transactions.sortCategory') }
              ]}
              onChange={setSorter}
            />
            <Button icon={<FontAwesomeIcon icon={faRotateLeft} />} onClick={resetFilters}>
              {t('transactions.reset')}
            </Button>
          </Space>

          <Table
            rowKey="_id"
            loading={loading}
            columns={columns}
            dataSource={transactions}
            pagination={{ pageSize: 8, showSizeChanger: true }}
            scroll={{ x: 900 }}
            className="transactions-table"
          />
        </Card>
      </div>

      <Modal
        title={editingTransaction ? t('transactions.edit') : t('transactions.create')}
        open={modalOpen}
        onCancel={closeModal}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={saveTransaction}>
          <Form.Item
            name="type"
            label={t('transactions.type')}
            rules={[{ required: true, message: t('validation.required') }]}
          >
            <Select options={transactionTypes.map(value => ({ value, label: t(`transactions.${value}`) }))} />
          </Form.Item>
          <Form.Item
            name="amount"
            label={t('transactions.amount')}
            rules={[{ required: true, message: t('validation.required') }]}
          >
            <InputNumber min={0.01} className="w-full" prefix="$" precision={2} />
          </Form.Item>
          <Form.Item
            name="category"
            label={t('transactions.category')}
            rules={[{ required: true, message: t('validation.required') }]}
          >
            <Select showSearch options={categories.map(value => ({ value, label: value }))} />
          </Form.Item>
          <Form.Item
            name="date"
            label={t('transactions.date')}
            rules={[{ required: true, message: t('validation.required') }]}
          >
            <DatePicker className="w-full" />
          </Form.Item>
          <Form.Item name="description" label={t('transactions.description')}>
            <Input.TextArea maxLength={200} showCount rows={4} />
          </Form.Item>
          <div className="modal-actions">
            <Button onClick={closeModal}>{t('common.cancel')}</Button>
            <Button type="primary" htmlType="submit" loading={saving}>
              {t('common.save')}
            </Button>
          </div>
        </Form>
      </Modal>
    </ContentPanel>
  );
};

export default Home;
