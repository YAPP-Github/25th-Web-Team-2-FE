import ConfirmModal from '@common/Modal/ConfirmModal';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDelete: () => void;
}

const DeleteConfirmModal = ({ isOpen, onClose, onDelete }: DeleteConfirmModalProps) => {
  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onClose}
      confirmTitle="해당 공고를 삭제할까요?"
      cancelText="닫기"
      confirmText="삭제하기"
      onConfirm={onDelete}
    />
  );
};

export default DeleteConfirmModal;
