import { useState, useEffect, useRef } from 'react';
import { Form, Button } from 'antd';

import { useSelector, useDispatch } from 'react-redux';
import { erp } from '@/redux/erp/actions';
import { selectRecordPaymentItem } from '@/redux/erp/selectors';
import useLanguage from '@/locale/useLanguage';

import Loading from '@/components/Loading';

import PaymentForm from '@/forms/PaymentForm';
import { useNavigate } from 'react-router-dom';
import calculate from '@/utils/calculate';

export default function RecordPayment({ config }: any) {
  const navigate = useNavigate();
  const translate = useLanguage();
  let { entity } = config;

  const dispatch: any = useDispatch();

  const { isLoading, isSuccess, current: currentInvoice }: any = useSelector(selectRecordPaymentItem);

  const [form] = Form.useForm();
  const submitted = useRef<{ fingerprint: string; requestId: string } | undefined>(undefined);

  const [maxAmount, setMaxAmount]: any = useState(0);
  useEffect(() => {
    if (currentInvoice) {
      const { credit, total, discount } = currentInvoice;
      setMaxAmount(calculate.sub(calculate.sub(total, discount), credit));
    }
  }, [currentInvoice]);
  useEffect(() => {
    if (isSuccess) {
      form.resetFields();
      dispatch(erp.resetAction({ actionType: 'recordPayment' }));
      dispatch(erp.list({ entity }));
      navigate(`/${entity}/`);
    }
  }, [isSuccess]);

  const onSubmit = (fieldsValue: any) => {
    if (currentInvoice) {
      const { _id: invoice } = currentInvoice;
      const client = currentInvoice.client && currentInvoice.client._id;
      fieldsValue = {
        ...fieldsValue,
        invoice,
        client,
      };
    }

    const fingerprint = JSON.stringify(fieldsValue);
    if (submitted.current?.fingerprint !== fingerprint) {
      submitted.current = { fingerprint, requestId: crypto.randomUUID() };
    }
    dispatch(
      erp.recordPayment({
        entity: 'payment',
        jsonData: { ...fieldsValue, requestId: submitted.current!.requestId },
      })
    );
  };

  return (
    <Loading isLoading={isLoading}>
      <Form form={form} layout="vertical" onFinish={onSubmit}>
        <PaymentForm maxAmount={maxAmount} />
        <Form.Item>
          <Button type="primary" htmlType="submit">
            {translate('Record Payment')}
          </Button>
        </Form.Item>
      </Form>
    </Loading>
  );
}
