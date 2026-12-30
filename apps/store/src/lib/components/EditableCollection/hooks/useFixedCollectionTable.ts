import { useRef } from 'react';
import type { CollectionRow } from '../types';
import {
  type RowVirtualizationOptions,
  useEditableRowVirtualization,
} from './useEditableRowVirtualization';

const getRowId = (row: CollectionRow) => row.clientId;

// Fixed lists need identity and error recovery even without selection or row mutations.
export const useFixedCollectionTable = <Row extends CollectionRow>({
  rows,
  virtualization,
}: {
  rows: readonly Row[];
  virtualization?: RowVirtualizationOptions<Row>;
}) => {
  // Keep attempt history when selection changes the action bar's contents.
  const handledAttempt = useRef(0);
  const { bodyRef, rowVirtualization, pinRow } = useEditableRowVirtualization(
    rows,
    virtualization
  );
  return {
    getRowId,
    bodyRef,
    rowVirtualization,
    errorRecovery: { handledAttempt, entries: rows, bodyRef, pinRow },
  };
};
