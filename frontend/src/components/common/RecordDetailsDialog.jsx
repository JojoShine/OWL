import { useEffect, useState } from 'react';
import { Alert, Button, Modal } from 'antd';
import { getRequestErrorMessage } from '@/lib/utils/request-error';

export function RecordDetailsDialog({ recordId, title, request, renderDetails, onClose }) {
  const [record, setRecord] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    request(recordId, { signal: controller.signal, errorMode: 'inline' })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (data) setRecord(data);
        else setError('详情暂时无法加载，请重试');
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setError(getRequestErrorMessage(reason, '详情加载失败，请重试'));
      });
    return () => controller.abort();
  }, [recordId, request, attempt]);

  return (
    <Modal
      open
      title={title}
      width={720}
      centered
      loading={!record && !error}
      onCancel={onClose}
      styles={{ body: { maxHeight: 'calc(85dvh - 96px)', overflowY: 'auto' } }}
      footer={<Button autoInsertSpace={false} onClick={onClose}>关闭</Button>}
    >
      {error ? (
        <Alert type="error" showIcon title={error}
          action={<Button size="small" onClick={() => setAttempt((previous) => previous + 1)}>重试</Button>} />
      ) : record && renderDetails(record)}
    </Modal>
  );
}
