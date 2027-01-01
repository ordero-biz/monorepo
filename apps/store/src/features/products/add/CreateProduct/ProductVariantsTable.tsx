import { DataTable, Typography } from '@ordero/ui';
import { useSelector } from '@tanstack/react-store';
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import {
  CollectionErrorSummary,
  createCollectionBlurStore,
  useFixedCollectionTable,
} from '@/lib/components/EditableCollection';
import { getColumns } from './columns';
import { PRODUCT_GENERATION_MODE } from './constants';
import { EditGeneratedProductVariantAttributes } from './EditGeneratedProductVariantAttributes';
import { useProductVariantAttributes } from './hooks/useProductVariantAttributes';
import { ProductVariantDetails } from './ProductVariantDetails';
import { ProductStatusContext } from './ProductVariantStatusField';
import type { ProductVariantsTableProps, VariantCells } from './types';
import {
  firstInvalidVariantControlId,
  getInvalidProductVariantIndexes,
  productVariantDetailFields,
} from './utils/productVariantErrorRecovery';
import { selectVariantErrors } from './utils/variantCollection';
import { createVariantEditor } from './utils/variantValidation';

// Generated variants have a fixed order and no removal/reordering in this step.
// Measured collapsed row at desktop density. Open details and errors resize dynamically.
const variantVirtualization = { threshold: 30, estimateRowHeight: () => 73 };
const getRowId = (variantIndex: number) => String(variantIndex);

export const ProductVariantsTable = ({
  productVariantsCreationForm: form,
  isEditingProductDetails = false,
  generatedAttributes,
  generationMode,
}: ProductVariantsTableProps) => {
  const { getVariantAttributes, updateVariantAttributes } =
    useProductVariantAttributes(generatedAttributes);
  const variantNames = useSelector(
    form.store,
    (state) => state.values.productVariants.map((variant) => variant.name),
    {
      compare: (previous, next) =>
        previous.length === next.length &&
        previous.every((name, index) => name === next[index]),
    }
  );

  const invalidDetailIndexes = useSelector(form.store, (state) =>
    getInvalidProductVariantIndexes(
      selectVariantErrors(state),
      productVariantDetailFields
    ).join(',')
  );

  const submissionAttempts = useSelector(
    form.store,
    (state) => state.submissionAttempts
  );

  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [editingVariantIndex, setEditingVariantIndex] = useState<number | null>(
    null
  );

  useLayoutEffect(() => {
    if (!invalidDetailIndexes || submissionAttempts === 0) return;
    setExpandedRows((current) => ({
      ...current,
      ...Object.fromEntries(
        invalidDetailIndexes.split(',').map((index) => [index, true])
      ),
    }));
  }, [invalidDetailIndexes, submissionAttempts]);

  const [blurredFields] = useState(createCollectionBlurStore);
  const status = useSelector(form.store, (state) => state.values.status);
  const pending = useSelector(form.store, (state) => state.isSubmitting);
  const count = variantNames.length;
  const rows = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => ({
        clientId: getRowId(index),
      })),
    [count]
  );
  const indexes = useMemo(() => rows.map((_, index) => index), [rows]);
  const { bodyRef, errorRecovery, rowVirtualization } = useFixedCollectionTable(
    { rows, virtualization: variantVirtualization }
  );
  const { pinRow } = errorRecovery;
  const editor = useMemo(
    () =>
      createVariantEditor(
        form,
        generationMode === PRODUCT_GENERATION_MODE.many
      ),
    [form, generationMode]
  );
  const cells = useMemo<VariantCells>(
    () => ({
      store: form.store,
      blurredFields,
      onEdit: editor.onEdit,
    }),
    [form, blurredFields, editor]
  );
  const columns = useMemo(() => getColumns(cells), [cells]);
  // Expanded details insert additional table rows, so DOM offsets cannot identify a variant.
  const revealInvalidCell = useCallback(
    (id: string) => {
      pinRow(id);
      if (invalidDetailIndexes.split(',').includes(id))
        setExpandedRows((current) => ({ ...current, [id]: true }));
      return () => {
        const targetId = firstInvalidVariantControlId(
          Number(id),
          selectVariantErrors(form.state)
        );
        return targetId
          ? (bodyRef.current?.querySelector<HTMLElement>(`#${targetId}`) ??
              null)
          : null;
      };
    },
    [bodyRef, form, invalidDetailIndexes, pinRow]
  );

  if (variantNames.length === 0) return null;

  return (
    <section
      aria-label="Product variants"
      className="mt-[var(--space-3)] flex flex-col gap-[var(--space-2)]"
    >
      <form.Field name="productVariants">{() => null}</form.Field>
      <CollectionErrorSummary
        {...errorRecovery}
        store={form.store}
        blurredFields={blurredFields}
        selectErrors={selectVariantErrors}
        itemLabel="Variant"
        disabled={pending || isEditingProductDetails}
        revealInvalidCell={revealInvalidCell}
      />
      <ProductStatusContext value={status}>
        <DataTable
          bodyRef={bodyRef}
          ariaLabel="Product variants"
          header={
            <div>
              <Typography variant="h5">
                Product variants ({variantNames.length})
              </Typography>
              <Typography variant="body2" color="text-secondary">
                Active variants can be supplied and sold; Draft variants cannot.
                Open details to edit attributes, description, and image.
              </Typography>
            </div>
          }
          columns={columns}
          data={indexes}
          rowVirtualization={rowVirtualization}
          getRowId={getRowId}
          rowDetails={{
            expandedRows,
            onExpandedRowsChange: setExpandedRows,
            getLabel: (index) => variantNames[index] || `Variant ${index + 1}`,
            render: (index) => (
              <ProductVariantDetails
                cells={cells}
                attributes={getVariantAttributes(index)}
                productVariantsCreationForm={form}
                variantIndex={index}
                productVariantName={variantNames[index]}
                requireAttributeValueIds={
                  generationMode === PRODUCT_GENERATION_MODE.many
                }
                onEditAttributes={setEditingVariantIndex}
              />
            ),
          }}
        />
      </ProductStatusContext>
      {editingVariantIndex !== null ? (
        <EditGeneratedProductVariantAttributes
          attributes={getVariantAttributes(editingVariantIndex)}
          onAttributesUpdated={updateVariantAttributes}
          onApply={editor.applyAttributes}
          productVariantsCreationForm={form}
          onOpenChange={(open) => {
            if (!open) setEditingVariantIndex(null);
          }}
          variantIndex={editingVariantIndex}
        />
      ) : null}
    </section>
  );
};
