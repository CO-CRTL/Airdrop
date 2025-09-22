/* eslint-disable */
"use client";
import * as React from "react";
import {
  Button,
  Flex,
  Grid,
  SwitchField,
  TextField,
} from "@aws-amplify/ui-react";
import { fetchByPath, getOverrideProps, validateField } from "./utils";
import { generateClient } from "aws-amplify/api";
import { getClickBatch } from "./graphql/queries";
import { updateClickBatch } from "./graphql/mutations";
const client = generateClient();
export default function ClickBatchUpdateForm(props) {
  const {
    id: idProp,
    clickBatch: clickBatchModelProp,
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
    userId: "",
    batchId: "",
    clickCount: "",
    startTime: "",
    endTime: "",
    isVerified: false,
    verificationTime: "",
    coEarned: "",
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [userId, setUserId] = React.useState(initialValues.userId);
  const [batchId, setBatchId] = React.useState(initialValues.batchId);
  const [clickCount, setClickCount] = React.useState(initialValues.clickCount);
  const [startTime, setStartTime] = React.useState(initialValues.startTime);
  const [endTime, setEndTime] = React.useState(initialValues.endTime);
  const [isVerified, setIsVerified] = React.useState(initialValues.isVerified);
  const [verificationTime, setVerificationTime] = React.useState(
    initialValues.verificationTime
  );
  const [coEarned, setCoEarned] = React.useState(initialValues.coEarned);
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = clickBatchRecord
      ? { ...initialValues, ...clickBatchRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setUserId(cleanValues.userId);
    setBatchId(cleanValues.batchId);
    setClickCount(cleanValues.clickCount);
    setStartTime(cleanValues.startTime);
    setEndTime(cleanValues.endTime);
    setIsVerified(cleanValues.isVerified);
    setVerificationTime(cleanValues.verificationTime);
    setCoEarned(cleanValues.coEarned);
    setErrors({});
  };
  const [clickBatchRecord, setClickBatchRecord] =
    React.useState(clickBatchModelProp);
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getClickBatch.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getClickBatch
        : clickBatchModelProp;
      setClickBatchRecord(record);
    };
    queryData();
  }, [idProp, clickBatchModelProp]);
  React.useEffect(resetStateValues, [clickBatchRecord]);
  const validations = {
    owner: [],
    userId: [{ type: "Required" }],
    batchId: [{ type: "Required" }],
    clickCount: [{ type: "Required" }],
    startTime: [{ type: "Required" }],
    endTime: [{ type: "Required" }],
    isVerified: [],
    verificationTime: [],
    coEarned: [],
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
          userId,
          batchId,
          clickCount,
          startTime,
          endTime,
          isVerified: isVerified ?? null,
          verificationTime: verificationTime ?? null,
          coEarned: coEarned ?? null,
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
            query: updateClickBatch.replaceAll("__typename", ""),
            variables: {
              input: {
                id: clickBatchRecord.id,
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
      {...getOverrideProps(overrides, "ClickBatchUpdateForm")}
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
              userId,
              batchId,
              clickCount,
              startTime,
              endTime,
              isVerified,
              verificationTime,
              coEarned,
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
        label="User id"
        isRequired={true}
        isReadOnly={false}
        value={userId}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId: value,
              batchId,
              clickCount,
              startTime,
              endTime,
              isVerified,
              verificationTime,
              coEarned,
            };
            const result = onChange(modelFields);
            value = result?.userId ?? value;
          }
          if (errors.userId?.hasError) {
            runValidationTasks("userId", value);
          }
          setUserId(value);
        }}
        onBlur={() => runValidationTasks("userId", userId)}
        errorMessage={errors.userId?.errorMessage}
        hasError={errors.userId?.hasError}
        {...getOverrideProps(overrides, "userId")}
      ></TextField>
      <TextField
        label="Batch id"
        isRequired={true}
        isReadOnly={false}
        value={batchId}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              batchId: value,
              clickCount,
              startTime,
              endTime,
              isVerified,
              verificationTime,
              coEarned,
            };
            const result = onChange(modelFields);
            value = result?.batchId ?? value;
          }
          if (errors.batchId?.hasError) {
            runValidationTasks("batchId", value);
          }
          setBatchId(value);
        }}
        onBlur={() => runValidationTasks("batchId", batchId)}
        errorMessage={errors.batchId?.errorMessage}
        hasError={errors.batchId?.hasError}
        {...getOverrideProps(overrides, "batchId")}
      ></TextField>
      <TextField
        label="Click count"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={clickCount}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              batchId,
              clickCount: value,
              startTime,
              endTime,
              isVerified,
              verificationTime,
              coEarned,
            };
            const result = onChange(modelFields);
            value = result?.clickCount ?? value;
          }
          if (errors.clickCount?.hasError) {
            runValidationTasks("clickCount", value);
          }
          setClickCount(value);
        }}
        onBlur={() => runValidationTasks("clickCount", clickCount)}
        errorMessage={errors.clickCount?.errorMessage}
        hasError={errors.clickCount?.hasError}
        {...getOverrideProps(overrides, "clickCount")}
      ></TextField>
      <TextField
        label="Start time"
        isRequired={true}
        isReadOnly={false}
        type="datetime-local"
        value={startTime && convertToLocal(new Date(startTime))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              batchId,
              clickCount,
              startTime: value,
              endTime,
              isVerified,
              verificationTime,
              coEarned,
            };
            const result = onChange(modelFields);
            value = result?.startTime ?? value;
          }
          if (errors.startTime?.hasError) {
            runValidationTasks("startTime", value);
          }
          setStartTime(value);
        }}
        onBlur={() => runValidationTasks("startTime", startTime)}
        errorMessage={errors.startTime?.errorMessage}
        hasError={errors.startTime?.hasError}
        {...getOverrideProps(overrides, "startTime")}
      ></TextField>
      <TextField
        label="End time"
        isRequired={true}
        isReadOnly={false}
        type="datetime-local"
        value={endTime && convertToLocal(new Date(endTime))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              batchId,
              clickCount,
              startTime,
              endTime: value,
              isVerified,
              verificationTime,
              coEarned,
            };
            const result = onChange(modelFields);
            value = result?.endTime ?? value;
          }
          if (errors.endTime?.hasError) {
            runValidationTasks("endTime", value);
          }
          setEndTime(value);
        }}
        onBlur={() => runValidationTasks("endTime", endTime)}
        errorMessage={errors.endTime?.errorMessage}
        hasError={errors.endTime?.hasError}
        {...getOverrideProps(overrides, "endTime")}
      ></TextField>
      <SwitchField
        label="Is verified"
        defaultChecked={false}
        isDisabled={false}
        isChecked={isVerified}
        onChange={(e) => {
          let value = e.target.checked;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              batchId,
              clickCount,
              startTime,
              endTime,
              isVerified: value,
              verificationTime,
              coEarned,
            };
            const result = onChange(modelFields);
            value = result?.isVerified ?? value;
          }
          if (errors.isVerified?.hasError) {
            runValidationTasks("isVerified", value);
          }
          setIsVerified(value);
        }}
        onBlur={() => runValidationTasks("isVerified", isVerified)}
        errorMessage={errors.isVerified?.errorMessage}
        hasError={errors.isVerified?.hasError}
        {...getOverrideProps(overrides, "isVerified")}
      ></SwitchField>
      <TextField
        label="Verification time"
        isRequired={false}
        isReadOnly={false}
        type="datetime-local"
        value={verificationTime && convertToLocal(new Date(verificationTime))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              batchId,
              clickCount,
              startTime,
              endTime,
              isVerified,
              verificationTime: value,
              coEarned,
            };
            const result = onChange(modelFields);
            value = result?.verificationTime ?? value;
          }
          if (errors.verificationTime?.hasError) {
            runValidationTasks("verificationTime", value);
          }
          setVerificationTime(value);
        }}
        onBlur={() => runValidationTasks("verificationTime", verificationTime)}
        errorMessage={errors.verificationTime?.errorMessage}
        hasError={errors.verificationTime?.hasError}
        {...getOverrideProps(overrides, "verificationTime")}
      ></TextField>
      <TextField
        label="Co earned"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={coEarned}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              batchId,
              clickCount,
              startTime,
              endTime,
              isVerified,
              verificationTime,
              coEarned: value,
            };
            const result = onChange(modelFields);
            value = result?.coEarned ?? value;
          }
          if (errors.coEarned?.hasError) {
            runValidationTasks("coEarned", value);
          }
          setCoEarned(value);
        }}
        onBlur={() => runValidationTasks("coEarned", coEarned)}
        errorMessage={errors.coEarned?.errorMessage}
        hasError={errors.coEarned?.hasError}
        {...getOverrideProps(overrides, "coEarned")}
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
          isDisabled={!(idProp || clickBatchModelProp)}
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
              !(idProp || clickBatchModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
