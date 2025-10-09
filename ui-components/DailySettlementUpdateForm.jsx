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
import { getDailySettlement } from "./graphql/queries";
import { updateDailySettlement } from "./graphql/mutations";
const client = generateClient();
export default function DailySettlementUpdateForm(props) {
  const {
    id: idProp,
    dailySettlement: dailySettlementModelProp,
    onSuccess,
    onError,
    onSubmit,
    onValidate,
    onChange,
    overrides,
    ...rest
  } = props;
  const initialValues = {
    date: "",
    totalUsers: "",
    totalCOEarned: "",
    settlementStatus: "",
    s3Bucket: "",
    s3Key: "",
    transactionHash: "",
    processedAt: "",
    cardanoEpoch: "",
    epochValidated: false,
  };
  const [date, setDate] = React.useState(initialValues.date);
  const [totalUsers, setTotalUsers] = React.useState(initialValues.totalUsers);
  const [totalCOEarned, setTotalCOEarned] = React.useState(
    initialValues.totalCOEarned
  );
  const [settlementStatus, setSettlementStatus] = React.useState(
    initialValues.settlementStatus
  );
  const [s3Bucket, setS3Bucket] = React.useState(initialValues.s3Bucket);
  const [s3Key, setS3Key] = React.useState(initialValues.s3Key);
  const [transactionHash, setTransactionHash] = React.useState(
    initialValues.transactionHash
  );
  const [processedAt, setProcessedAt] = React.useState(
    initialValues.processedAt
  );
  const [cardanoEpoch, setCardanoEpoch] = React.useState(
    initialValues.cardanoEpoch
  );
  const [epochValidated, setEpochValidated] = React.useState(
    initialValues.epochValidated
  );
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = dailySettlementRecord
      ? { ...initialValues, ...dailySettlementRecord }
      : initialValues;
    setDate(cleanValues.date);
    setTotalUsers(cleanValues.totalUsers);
    setTotalCOEarned(cleanValues.totalCOEarned);
    setSettlementStatus(cleanValues.settlementStatus);
    setS3Bucket(cleanValues.s3Bucket);
    setS3Key(cleanValues.s3Key);
    setTransactionHash(cleanValues.transactionHash);
    setProcessedAt(cleanValues.processedAt);
    setCardanoEpoch(cleanValues.cardanoEpoch);
    setEpochValidated(cleanValues.epochValidated);
    setErrors({});
  };
  const [dailySettlementRecord, setDailySettlementRecord] = React.useState(
    dailySettlementModelProp
  );
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getDailySettlement.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getDailySettlement
        : dailySettlementModelProp;
      setDailySettlementRecord(record);
    };
    queryData();
  }, [idProp, dailySettlementModelProp]);
  React.useEffect(resetStateValues, [dailySettlementRecord]);
  const validations = {
    date: [{ type: "Required" }],
    totalUsers: [],
    totalCOEarned: [],
    settlementStatus: [],
    s3Bucket: [],
    s3Key: [],
    transactionHash: [],
    processedAt: [],
    cardanoEpoch: [],
    epochValidated: [],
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
          date,
          totalUsers: totalUsers ?? null,
          totalCOEarned: totalCOEarned ?? null,
          settlementStatus: settlementStatus ?? null,
          s3Bucket: s3Bucket ?? null,
          s3Key: s3Key ?? null,
          transactionHash: transactionHash ?? null,
          processedAt: processedAt ?? null,
          cardanoEpoch: cardanoEpoch ?? null,
          epochValidated: epochValidated ?? null,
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
            query: updateDailySettlement.replaceAll("__typename", ""),
            variables: {
              input: {
                id: dailySettlementRecord.id,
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
      {...getOverrideProps(overrides, "DailySettlementUpdateForm")}
      {...rest}
    >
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
              date: value,
              totalUsers,
              totalCOEarned,
              settlementStatus,
              s3Bucket,
              s3Key,
              transactionHash,
              processedAt,
              cardanoEpoch,
              epochValidated,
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
      <TextField
        label="Total users"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={totalUsers}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              date,
              totalUsers: value,
              totalCOEarned,
              settlementStatus,
              s3Bucket,
              s3Key,
              transactionHash,
              processedAt,
              cardanoEpoch,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.totalUsers ?? value;
          }
          if (errors.totalUsers?.hasError) {
            runValidationTasks("totalUsers", value);
          }
          setTotalUsers(value);
        }}
        onBlur={() => runValidationTasks("totalUsers", totalUsers)}
        errorMessage={errors.totalUsers?.errorMessage}
        hasError={errors.totalUsers?.hasError}
        {...getOverrideProps(overrides, "totalUsers")}
      ></TextField>
      <TextField
        label="Total co earned"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={totalCOEarned}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              date,
              totalUsers,
              totalCOEarned: value,
              settlementStatus,
              s3Bucket,
              s3Key,
              transactionHash,
              processedAt,
              cardanoEpoch,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.totalCOEarned ?? value;
          }
          if (errors.totalCOEarned?.hasError) {
            runValidationTasks("totalCOEarned", value);
          }
          setTotalCOEarned(value);
        }}
        onBlur={() => runValidationTasks("totalCOEarned", totalCOEarned)}
        errorMessage={errors.totalCOEarned?.errorMessage}
        hasError={errors.totalCOEarned?.hasError}
        {...getOverrideProps(overrides, "totalCOEarned")}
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
              date,
              totalUsers,
              totalCOEarned,
              settlementStatus: value,
              s3Bucket,
              s3Key,
              transactionHash,
              processedAt,
              cardanoEpoch,
              epochValidated,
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
          children="Processing"
          value="processing"
          {...getOverrideProps(overrides, "settlementStatusoption1")}
        ></option>
        <option
          children="Completed"
          value="completed"
          {...getOverrideProps(overrides, "settlementStatusoption2")}
        ></option>
        <option
          children="Failed"
          value="failed"
          {...getOverrideProps(overrides, "settlementStatusoption3")}
        ></option>
      </SelectField>
      <TextField
        label="S3 bucket"
        isRequired={false}
        isReadOnly={false}
        value={s3Bucket}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              date,
              totalUsers,
              totalCOEarned,
              settlementStatus,
              s3Bucket: value,
              s3Key,
              transactionHash,
              processedAt,
              cardanoEpoch,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.s3Bucket ?? value;
          }
          if (errors.s3Bucket?.hasError) {
            runValidationTasks("s3Bucket", value);
          }
          setS3Bucket(value);
        }}
        onBlur={() => runValidationTasks("s3Bucket", s3Bucket)}
        errorMessage={errors.s3Bucket?.errorMessage}
        hasError={errors.s3Bucket?.hasError}
        {...getOverrideProps(overrides, "s3Bucket")}
      ></TextField>
      <TextField
        label="S3 key"
        isRequired={false}
        isReadOnly={false}
        value={s3Key}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              date,
              totalUsers,
              totalCOEarned,
              settlementStatus,
              s3Bucket,
              s3Key: value,
              transactionHash,
              processedAt,
              cardanoEpoch,
              epochValidated,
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
              date,
              totalUsers,
              totalCOEarned,
              settlementStatus,
              s3Bucket,
              s3Key,
              transactionHash: value,
              processedAt,
              cardanoEpoch,
              epochValidated,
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
      <TextField
        label="Processed at"
        isRequired={false}
        isReadOnly={false}
        type="datetime-local"
        value={processedAt && convertToLocal(new Date(processedAt))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              date,
              totalUsers,
              totalCOEarned,
              settlementStatus,
              s3Bucket,
              s3Key,
              transactionHash,
              processedAt: value,
              cardanoEpoch,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.processedAt ?? value;
          }
          if (errors.processedAt?.hasError) {
            runValidationTasks("processedAt", value);
          }
          setProcessedAt(value);
        }}
        onBlur={() => runValidationTasks("processedAt", processedAt)}
        errorMessage={errors.processedAt?.errorMessage}
        hasError={errors.processedAt?.hasError}
        {...getOverrideProps(overrides, "processedAt")}
      ></TextField>
      <TextField
        label="Cardano epoch"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={cardanoEpoch}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              date,
              totalUsers,
              totalCOEarned,
              settlementStatus,
              s3Bucket,
              s3Key,
              transactionHash,
              processedAt,
              cardanoEpoch: value,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.cardanoEpoch ?? value;
          }
          if (errors.cardanoEpoch?.hasError) {
            runValidationTasks("cardanoEpoch", value);
          }
          setCardanoEpoch(value);
        }}
        onBlur={() => runValidationTasks("cardanoEpoch", cardanoEpoch)}
        errorMessage={errors.cardanoEpoch?.errorMessage}
        hasError={errors.cardanoEpoch?.hasError}
        {...getOverrideProps(overrides, "cardanoEpoch")}
      ></TextField>
      <SwitchField
        label="Epoch validated"
        defaultChecked={false}
        isDisabled={false}
        isChecked={epochValidated}
        onChange={(e) => {
          let value = e.target.checked;
          if (onChange) {
            const modelFields = {
              date,
              totalUsers,
              totalCOEarned,
              settlementStatus,
              s3Bucket,
              s3Key,
              transactionHash,
              processedAt,
              cardanoEpoch,
              epochValidated: value,
            };
            const result = onChange(modelFields);
            value = result?.epochValidated ?? value;
          }
          if (errors.epochValidated?.hasError) {
            runValidationTasks("epochValidated", value);
          }
          setEpochValidated(value);
        }}
        onBlur={() => runValidationTasks("epochValidated", epochValidated)}
        errorMessage={errors.epochValidated?.errorMessage}
        hasError={errors.epochValidated?.hasError}
        {...getOverrideProps(overrides, "epochValidated")}
      ></SwitchField>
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
          isDisabled={!(idProp || dailySettlementModelProp)}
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
              !(idProp || dailySettlementModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
