import {
  type UpdateLossData,
  type UpdateLossFieldData,
  updateLoss,
} from '@/lib/client/api/losses';

type SubmitUpdateLossArgs = {
  lossId: UpdateLossData['lossId'];
  expectedVersion: UpdateLossData['expectedVersion'];
  submitData: UpdateLossFieldData;
};

export const submitUpdateLoss = ({
  lossId,
  expectedVersion,
  submitData,
}: SubmitUpdateLossArgs) =>
  updateLoss({
    ...submitData,
    lossId,
    expectedVersion,
  });
