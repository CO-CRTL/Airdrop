/* eslint-disable */
"use client";
import * as React from "react";
import {
  Button,
  Flex,
  Grid,
  SelectField,
  SwitchField,
  TextField,
} from "@aws-amplify/ui-react";
import { fetchByPath, getOverrideProps, validateField } from "./utils";
import { generateClient } from "aws-amplify/api";
import { getMiningVerification } from "./graphql/queries";
import { updateMiningVerification } from "./graphql/mutations";
const client = generateClient();
export default function MiningVerificationUpdateForm(props) {
  const {
    id: idProp,
    miningVerification: miningVerificationModelProp,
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
    date: "",
    isVerified: false,
    adWatched: false,
    verificationTime: "",
    stepsCount: "",
    clicksCount: "",
    coEarned: "",
    settlementStatus: "",
    s3Key: "",
    transactionHash: "",
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [userId, setUserId] = React.useState(initialValues.userId);
  const [date, setDate] = React.useState(initialValues.date);
  const [isVerified, setIsVerified] = React.useState(initialValues.isVerified);
  const [adWatched, setAdWatched] = React.useState(initialValues.adWatched);
  const [verificationTime, setVerificationTime] = React.useState(
    initialValues.verificationTime
  );
  const [stepsCount, setStepsCount] = React.useState(initialValues.stepsCount);
  const [clicksCount, setClicksCount] = React.useState(
    initialValues.clicksCount
  );
  const [coEarned, setCoEarned] = React.useState(initialValues.coEarned);
  const [settlementStatus, setSettlementStatus] = React.useState(
    initialValues.settlementStatus
  );
  const [s3Key, setS3Key] = React.useState(initialValues.s3Key);
  const [transactionHash, setTransactionHash] = React.useState(
    initialValues.transactionHash
  );
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = miningVerificationRecord
      ? { ...initialValues, ...miningVerificationRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setUserId(cleanValues.userId);
    setDate(cleanValues.date);
    setIsVerified(cleanValues.isVerified);
    setAdWatched(cleanValues.adWatched);
    setVerificationTime(cleanValues.verificationTime);
    setStepsCount(cleanValues.stepsCount);
    setClicksCount(cleanValues.clicksCount);
    setCoEarned(cleanValues.coEarned);
    setSettlementStatus(cleanValues.settlementStatus);
    setS3Key(cleanValues.s3Key);
    setTransactionHash(cleanValues.transactionHash);
    setErrors({});
  };
  const [miningVerificationRecord, setMiningVerificationRecord] =
    React.useState(miningVerificationModelProp);
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getMiningVerification.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getMiningVerification
        : miningVerificationModelProp;
      setMiningVerificationRecord(record);
    };
    queryData();
  }, [idProp, miningVerificationModelProp]);
  React.useEffect(resetStateValues, [miningVerificationRecord]);
  const validations = {
    owner: [],
    userId: [{ type: "Required" }],
    date: [{ type: "Required" }],
    isVerified: [{ type: "Required" }],
    adWatched: [{ type: "Required" }],
    verificationTime: [],
    stepsCount: [],
    clicksCount: [],
    coEarned: [],
    settlementStatus: [],
    s3Key: [],
    transactionHash: [],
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
          date,
          isVerified,
          adWatched,
          verificationTime: verificationTime ?? null,
          stepsCount: stepsCount ?? null,
          clicksCount: clicksCount ?? null,
          coEarned: coEarned ?? null,
          settlementStatus: settlementStatus ?? null,
          s3Key: s3Key ?? null,
          transactionHash: transactionHash ?? null,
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
            query: updateMiningVerification.replaceAll("__typename", ""),
            variables: {
              input: {
                id: miningVerificationRecord.id,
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
      {...getOverrideProps(overrides, "MiningVerificationUpdateForm")}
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
              date,
              isVerified,
              adWatched,
              verificationTime,
              stepsCount,
              clicksCount,
              coEarned,
              settlementStatus,
              s3Key,
              transactionHash,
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
              date,
              isVerified,
              adWatched,
              verificationTime,
              stepsCount,
              clicksCount,
              coEarned,
              settlementStatus,
              s3Key,
              transactionHash,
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
        label="Date"
        isRequired={true}
        isReadOnly={false}
        type="date"
        value={date}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date: value,
              isVerified,
              adWatched,
              verificationTime,
              stepsCount,
              clicksCount,
              coEarned,
              settlementStatus,
              s3Key,
              transactionHash,
            };
            const result = onChange(modelFields);
            value = result?.date ?? value;
          }
          if (errors.date?.hasError) {
            runValidationTasks("date", value);
          }
          setDate(value);
        }}
        onBlur={() => runValidationTasks("date", date)}
        errorMessage={errors.date?.errorMessage}
        hasError={errors.date?.hasError}
        {...getOverrideProps(overrides, "date")}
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
              date,
              isVerified: value,
              adWatched,
              verificationTime,
              stepsCount,
              clicksCount,
              coEarned,
              settlementStatus,
              s3Key,
              transactionHash,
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
      <SwitchField
        label="Ad watched"
        defaultChecked={false}
        isDisabled={false}
        isChecked={adWatched}
        onChange={(e) => {
          let value = e.target.checked;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              isVerified,
              adWatched: value,
              verificationTime,
              stepsCount,
              clicksCount,
              coEarned,
              settlementStatus,
              s3Key,
              transactionHash,
            };
            const result = onChange(modelFields);
            value = result?.adWatched ?? value;
          }
          if (errors.adWatched?.hasError) {
            runValidationTasks("adWatched", value);
          }
          setAdWatched(value);
        }}
        onBlur={() => runValidationTasks("adWatched", adWatched)}
        errorMessage={errors.adWatched?.errorMessage}
        hasError={errors.adWatched?.hasError}
        {...getOverrideProps(overrides, "adWatched")}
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
              date,
              isVerified,
              adWatched,
              verificationTime: value,
              stepsCount,
              clicksCount,
              coEarned,
              settlementStatus,
              s3Key,
              transactionHash,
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
        label="Steps count"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={stepsCount}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              isVerified,
              adWatched,
              verificationTime,
              stepsCount: value,
              clicksCount,
              coEarned,
              settlementStatus,
              s3Key,
              transactionHash,
            };
            const result = onChange(modelFields);
            value = result?.stepsCount ?? value;
          }
          if (errors.stepsCount?.hasError) {
            runValidationTasks("stepsCount", value);
          }
          setStepsCount(value);
        }}
        onBlur={() => runValidationTasks("stepsCount", stepsCount)}
        errorMessage={errors.stepsCount?.errorMessage}
        hasError={errors.stepsCount?.hasError}
        {...getOverrideProps(overrides, "stepsCount")}
      ></TextField>
      <TextField
        label="Clicks count"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={clicksCount}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              isVerified,
              adWatched,
              verificationTime,
              stepsCount,
              clicksCount: value,
              coEarned,
              settlementStatus,
              s3Key,
              transactionHash,
            };
            const result = onChange(modelFields);
            value = result?.clicksCount ?? value;
          }
          if (errors.clicksCount?.hasError) {
            runValidationTasks("clicksCount", value);
          }
          setClicksCount(value);
        }}
        onBlur={() => runValidationTasks("clicksCount", clicksCount)}
        errorMessage={errors.clicksCount?.errorMessage}
        hasError={errors.clicksCount?.hasError}
        {...getOverrideProps(overrides, "clicksCount")}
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
              date,
              isVerified,
              adWatched,
              verificationTime,
              stepsCount,
              clicksCount,
              coEarned: value,
              settlementStatus,
              s3Key,
              transactionHash,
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
      <SelectField
        label="Settlement status"
        placeholder="Please select an option"
        isDisabled={false}
        value={settlementStatus}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              isVerified,
              adWatched,
              verificationTime,
              stepsCount,
              clicksCount,
              coEarned,
              settlementStatus: value,
              s3Key,
              transactionHash,
            };
            const result = onChange(modelFields);
            value = result?.settlementStatus ?? value;
          }
          if (errors.settlementStatus?.hasError) {
            runValidationTasks("settlementStatus", value);
          }
          setSettlementStatus(value);
        }}
        onBlur={() => runValidationTasks("settlementStatus", settlementStatus)}
        errorMessage={errors.settlementStatus?.errorMessage}
        hasError={errors.settlementStatus?.hasError}
        {...getOverrideProps(overrides, "settlementStatus")}
      >
        <option
          children="Pending"
          value="pending"
          {...getOverrideProps(overrides, "settlementStatusoption0")}
        ></option>
        <option
          children="Uploaded"
          value="uploaded"
          {...getOverrideProps(overrides, "settlementStatusoption1")}
        ></option>
        <option
          children="Settled"
          value="settled"
          {...getOverrideProps(overrides, "settlementStatusoption2")}
        ></option>
        <option
          children="Failed"
          value="failed"
          {...getOverrideProps(overrides, "settlementStatusoption3")}
        ></option>
      </SelectField>
      <TextField
        label="S3 key"
        isRequired={false}
        isReadOnly={false}
        value={s3Key}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              isVerified,
              adWatched,
              verificationTime,
              stepsCount,
              clicksCount,
              coEarned,
              settlementStatus,
              s3Key: value,
              transactionHash,
            };
            const result = onChange(modelFields);
            value = result?.s3Key ?? value;
          }
          if (errors.s3Key?.hasError) {
            runValidationTasks("s3Key", value);
          }
          setS3Key(value);
        }}
        onBlur={() => runValidationTasks("s3Key", s3Key)}
        errorMessage={errors.s3Key?.errorMessage}
        hasError={errors.s3Key?.hasError}
        {...getOverrideProps(overrides, "s3Key")}
      ></TextField>
      <TextField
        label="Transaction hash"
        isRequired={false}
        isReadOnly={false}
        value={transactionHash}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              isVerified,
              adWatched,
              verificationTime,
              stepsCount,
              clicksCount,
              coEarned,
              settlementStatus,
              s3Key,
              transactionHash: value,
            };
            const result = onChange(modelFields);
            value = result?.transactionHash ?? value;
          }
          if (errors.transactionHash?.hasError) {
            runValidationTasks("transactionHash", value);
          }
          setTransactionHash(value);
        }}
        onBlur={() => runValidationTasks("transactionHash", transactionHash)}
        errorMessage={errors.transactionHash?.errorMessage}
        hasError={errors.transactionHash?.hasError}
        {...getOverrideProps(overrides, "transactionHash")}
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
          isDisabled={!(idProp || miningVerificationModelProp)}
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
              !(idProp || miningVerificationModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
