/* eslint-disable */
"use client";
import * as React from "react";
import {
  Button,
  Flex,
  Grid,
  SelectField,
  TextField,
} from "@aws-amplify/ui-react";
import { fetchByPath, getOverrideProps, validateField } from "./utils";
import { generateClient } from "aws-amplify/api";
import { getReferralReward } from "./graphql/queries";
import { updateReferralReward } from "./graphql/mutations";
const client = generateClient();
export default function ReferralRewardUpdateForm(props) {
  const {
    id: idProp,
    referralReward: referralRewardModelProp,
    onSuccess,
    onError,
    onSubmit,
    onValidate,
    onChange,
    overrides,
    ...rest
  } = props;
  const initialValues = {
    owner: "",
    referrerId: "",
    referredId: "",
    rewardAmount: "",
    status: "",
    createdAt: "",
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [referrerId, setReferrerId] = React.useState(initialValues.referrerId);
  const [referredId, setReferredId] = React.useState(initialValues.referredId);
  const [rewardAmount, setRewardAmount] = React.useState(
    initialValues.rewardAmount
  );
  const [status, setStatus] = React.useState(initialValues.status);
  const [createdAt, setCreatedAt] = React.useState(initialValues.createdAt);
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = referralRewardRecord
      ? { ...initialValues, ...referralRewardRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setReferrerId(cleanValues.referrerId);
    setReferredId(cleanValues.referredId);
    setRewardAmount(cleanValues.rewardAmount);
    setStatus(cleanValues.status);
    setCreatedAt(cleanValues.createdAt);
    setErrors({});
  };
  const [referralRewardRecord, setReferralRewardRecord] = React.useState(
    referralRewardModelProp
  );
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getReferralReward.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getReferralReward
        : referralRewardModelProp;
      setReferralRewardRecord(record);
    };
    queryData();
  }, [idProp, referralRewardModelProp]);
  React.useEffect(resetStateValues, [referralRewardRecord]);
  const validations = {
    owner: [],
    referrerId: [{ type: "Required" }],
    referredId: [{ type: "Required" }],
    rewardAmount: [{ type: "Required" }],
    status: [],
    createdAt: [{ type: "Required" }],
  };
  const runValidationTasks = async (
    fieldName,
    currentValue,
    getDisplayValue
  ) => {
    const value =
      currentValue && getDisplayValue
        ? getDisplayValue(currentValue)
        : currentValue;
    let validationResponse = validateField(value, validations[fieldName]);
    const customValidator = fetchByPath(onValidate, fieldName);
    if (customValidator) {
      validationResponse = await customValidator(value, validationResponse);
    }
    setErrors((errors) => ({ ...errors, [fieldName]: validationResponse }));
    return validationResponse;
  };
  const convertToLocal = (date) => {
    const df = new Intl.DateTimeFormat("default", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      calendar: "iso8601",
      numberingSystem: "latn",
      hourCycle: "h23",
    });
    const parts = df.formatToParts(date).reduce((acc, part) => {
      acc[part.type] = part.value;
      return acc;
    }, {});
    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
  };
  return (
    <Grid
      as="form"
      rowGap="15px"
      columnGap="15px"
      padding="20px"
      onSubmit={async (event) => {
        event.preventDefault();
        let modelFields = {
          owner: owner ?? null,
          referrerId,
          referredId,
          rewardAmount,
          status: status ?? null,
          createdAt,
        };
        const validationResponses = await Promise.all(
          Object.keys(validations).reduce((promises, fieldName) => {
            if (Array.isArray(modelFields[fieldName])) {
              promises.push(
                ...modelFields[fieldName].map((item) =>
                  runValidationTasks(fieldName, item)
                )
              );
              return promises;
            }
            promises.push(
              runValidationTasks(fieldName, modelFields[fieldName])
            );
            return promises;
          }, [])
        );
        if (validationResponses.some((r) => r.hasError)) {
          return;
        }
        if (onSubmit) {
          modelFields = onSubmit(modelFields);
        }
        try {
          Object.entries(modelFields).forEach(([key, value]) => {
            if (typeof value === "string" && value === "") {
              modelFields[key] = null;
            }
          });
          await client.graphql({
            query: updateReferralReward.replaceAll("__typename", ""),
            variables: {
              input: {
                id: referralRewardRecord.id,
                ...modelFields,
              },
            },
          });
          if (onSuccess) {
            onSuccess(modelFields);
          }
        } catch (err) {
          if (onError) {
            const messages = err.errors.map((e) => e.message).join("\n");
            onError(modelFields, messages);
          }
        }
      }}
      {...getOverrideProps(overrides, "ReferralRewardUpdateForm")}
      {...rest}
    >
      <TextField
        label="Owner"
        isRequired={false}
        isReadOnly={false}
        value={owner}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner: value,
              referrerId,
              referredId,
              rewardAmount,
              status,
              createdAt,
            };
            const result = onChange(modelFields);
            value = result?.owner ?? value;
          }
          if (errors.owner?.hasError) {
            runValidationTasks("owner", value);
          }
          setOwner(value);
        }}
        onBlur={() => runValidationTasks("owner", owner)}
        errorMessage={errors.owner?.errorMessage}
        hasError={errors.owner?.hasError}
        {...getOverrideProps(overrides, "owner")}
      ></TextField>
      <TextField
        label="Referrer id"
        isRequired={true}
        isReadOnly={false}
        value={referrerId}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              referrerId: value,
              referredId,
              rewardAmount,
              status,
              createdAt,
            };
            const result = onChange(modelFields);
            value = result?.referrerId ?? value;
          }
          if (errors.referrerId?.hasError) {
            runValidationTasks("referrerId", value);
          }
          setReferrerId(value);
        }}
        onBlur={() => runValidationTasks("referrerId", referrerId)}
        errorMessage={errors.referrerId?.errorMessage}
        hasError={errors.referrerId?.hasError}
        {...getOverrideProps(overrides, "referrerId")}
      ></TextField>
      <TextField
        label="Referred id"
        isRequired={true}
        isReadOnly={false}
        value={referredId}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              referrerId,
              referredId: value,
              rewardAmount,
              status,
              createdAt,
            };
            const result = onChange(modelFields);
            value = result?.referredId ?? value;
          }
          if (errors.referredId?.hasError) {
            runValidationTasks("referredId", value);
          }
          setReferredId(value);
        }}
        onBlur={() => runValidationTasks("referredId", referredId)}
        errorMessage={errors.referredId?.errorMessage}
        hasError={errors.referredId?.hasError}
        {...getOverrideProps(overrides, "referredId")}
      ></TextField>
      <TextField
        label="Reward amount"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={rewardAmount}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              referrerId,
              referredId,
              rewardAmount: value,
              status,
              createdAt,
            };
            const result = onChange(modelFields);
            value = result?.rewardAmount ?? value;
          }
          if (errors.rewardAmount?.hasError) {
            runValidationTasks("rewardAmount", value);
          }
          setRewardAmount(value);
        }}
        onBlur={() => runValidationTasks("rewardAmount", rewardAmount)}
        errorMessage={errors.rewardAmount?.errorMessage}
        hasError={errors.rewardAmount?.hasError}
        {...getOverrideProps(overrides, "rewardAmount")}
      ></TextField>
      <SelectField
        label="Status"
        placeholder="Please select an option"
        isDisabled={false}
        value={status}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              referrerId,
              referredId,
              rewardAmount,
              status: value,
              createdAt,
            };
            const result = onChange(modelFields);
            value = result?.status ?? value;
          }
          if (errors.status?.hasError) {
            runValidationTasks("status", value);
          }
          setStatus(value);
        }}
        onBlur={() => runValidationTasks("status", status)}
        errorMessage={errors.status?.errorMessage}
        hasError={errors.status?.hasError}
        {...getOverrideProps(overrides, "status")}
      >
        <option
          children="Pending"
          value="pending"
          {...getOverrideProps(overrides, "statusoption0")}
        ></option>
        <option
          children="Completed"
          value="completed"
          {...getOverrideProps(overrides, "statusoption1")}
        ></option>
        <option
          children="Failed"
          value="failed"
          {...getOverrideProps(overrides, "statusoption2")}
        ></option>
      </SelectField>
      <TextField
        label="Created at"
        isRequired={true}
        isReadOnly={false}
        type="datetime-local"
        value={createdAt && convertToLocal(new Date(createdAt))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              owner,
              referrerId,
              referredId,
              rewardAmount,
              status,
              createdAt: value,
            };
            const result = onChange(modelFields);
            value = result?.createdAt ?? value;
          }
          if (errors.createdAt?.hasError) {
            runValidationTasks("createdAt", value);
          }
          setCreatedAt(value);
        }}
        onBlur={() => runValidationTasks("createdAt", createdAt)}
        errorMessage={errors.createdAt?.errorMessage}
        hasError={errors.createdAt?.hasError}
        {...getOverrideProps(overrides, "createdAt")}
      ></TextField>
      <Flex
        justifyContent="space-between"
        {...getOverrideProps(overrides, "CTAFlex")}
      >
        <Button
          children="Reset"
          type="reset"
          onClick={(event) => {
            event.preventDefault();
            resetStateValues();
          }}
          isDisabled={!(idProp || referralRewardModelProp)}
          {...getOverrideProps(overrides, "ResetButton")}
        ></Button>
        <Flex
          gap="15px"
          {...getOverrideProps(overrides, "RightAlignCTASubFlex")}
        >
          <Button
            children="Submit"
            type="submit"
            variation="primary"
            isDisabled={
              !(idProp || referralRewardModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
