import {
  type UpdateSurplusData,
  type UpdateSurplusFieldData,
  updateSurplus,
} from '@/lib/client/api/surpluses';

type SubmitUpdateSurplusArgs = {
  surplusId: UpdateSurplusData['surplusId'];
  expectedVersion: UpdateSurplusData['expectedVersion'];
  submitData: UpdateSurplusFieldData;
};

export const submitUpdateSurplus = ({
  surplusId,
  expectedVersion,
  submitData,
}: SubmitUpdateSurplusArgs) =>
  updateSurplus({
    ...submitData,
    surplusId,
    expectedVersion,
  });
