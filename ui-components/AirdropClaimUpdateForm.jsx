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
import { getAirdropClaim } from "./graphql/queries";
import { updateAirdropClaim } from "./graphql/mutations";
const client = generateClient();
export default function AirdropClaimUpdateForm(props) {
  const {
    id: idProp,
    airdropClaim: airdropClaimModelProp,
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
    amount: "",
    claimedAt: "",
    status: "",
    transactionHash: "",
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [userId, setUserId] = React.useState(initialValues.userId);
  const [amount, setAmount] = React.useState(initialValues.amount);
  const [claimedAt, setClaimedAt] = React.useState(initialValues.claimedAt);
  const [status, setStatus] = React.useState(initialValues.status);
  const [transactionHash, setTransactionHash] = React.useState(
    initialValues.transactionHash
  );
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = airdropClaimRecord
      ? { ...initialValues, ...airdropClaimRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setUserId(cleanValues.userId);
    setAmount(cleanValues.amount);
    setClaimedAt(cleanValues.claimedAt);
    setStatus(cleanValues.status);
    setTransactionHash(cleanValues.transactionHash);
    setErrors({});
  };
  const [airdropClaimRecord, setAirdropClaimRecord] = React.useState(
    airdropClaimModelProp
  );
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getAirdropClaim.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getAirdropClaim
        : airdropClaimModelProp;
      setAirdropClaimRecord(record);
    };
    queryData();
  }, [idProp, airdropClaimModelProp]);
  React.useEffect(resetStateValues, [airdropClaimRecord]);
  const validations = {
    owner: [],
    userId: [{ type: "Required" }],
    amount: [{ type: "Required" }],
    claimedAt: [],
    status: [],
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
          amount,
          claimedAt: claimedAt ?? null,
          status: status ?? null,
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
            query: updateAirdropClaim.replaceAll("__typename", ""),
            variables: {
              input: {
                id: airdropClaimRecord.id,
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
      {...getOverrideProps(overrides, "AirdropClaimUpdateForm")}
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
              amount,
              claimedAt,
              status,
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
              amount,
              claimedAt,
              status,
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
        label="Amount"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={amount}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              amount: value,
              claimedAt,
              status,
              transactionHash,
            };
            const result = onChange(modelFields);
            value = result?.amount ?? value;
          }
          if (errors.amount?.hasError) {
            runValidationTasks("amount", value);
          }
          setAmount(value);
        }}
        onBlur={() => runValidationTasks("amount", amount)}
        errorMessage={errors.amount?.errorMessage}
        hasError={errors.amount?.hasError}
        {...getOverrideProps(overrides, "amount")}
      ></TextField>
      <TextField
        label="Claimed at"
        isRequired={false}
        isReadOnly={false}
        type="datetime-local"
        value={claimedAt && convertToLocal(new Date(claimedAt))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              amount,
              claimedAt: value,
              status,
              transactionHash,
            };
            const result = onChange(modelFields);
            value = result?.claimedAt ?? value;
          }
          if (errors.claimedAt?.hasError) {
            runValidationTasks("claimedAt", value);
          }
          setClaimedAt(value);
        }}
        onBlur={() => runValidationTasks("claimedAt", claimedAt)}
        errorMessage={errors.claimedAt?.errorMessage}
        hasError={errors.claimedAt?.hasError}
        {...getOverrideProps(overrides, "claimedAt")}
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
              userId,
              amount,
              claimedAt,
              status: value,
              transactionHash,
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
              amount,
              claimedAt,
              status,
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
          isDisabled={!(idProp || airdropClaimModelProp)}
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
              !(idProp || airdropClaimModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
