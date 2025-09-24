/* eslint-disable */
"use client";
import * as React from "react";
import { Button, Flex, Grid, TextField } from "@aws-amplify/ui-react";
import { fetchByPath, getOverrideProps, validateField } from "./utils";
import { generateClient } from "aws-amplify/api";
import { getAirdropPool } from "./graphql/queries";
import { updateAirdropPool } from "./graphql/mutations";
const client = generateClient();
export default function AirdropPoolUpdateForm(props) {
  const {
    id: idProp,
    airdropPool: airdropPoolModelProp,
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
    windowId: "",
    tokenPolicyId: "",
    tokenName: "",
    amountAda: "",
    createdAt: "",
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [windowId, setWindowId] = React.useState(initialValues.windowId);
  const [tokenPolicyId, setTokenPolicyId] = React.useState(
    initialValues.tokenPolicyId
  );
  const [tokenName, setTokenName] = React.useState(initialValues.tokenName);
  const [amountAda, setAmountAda] = React.useState(initialValues.amountAda);
  const [createdAt, setCreatedAt] = React.useState(initialValues.createdAt);
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = airdropPoolRecord
      ? { ...initialValues, ...airdropPoolRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setWindowId(cleanValues.windowId);
    setTokenPolicyId(cleanValues.tokenPolicyId);
    setTokenName(cleanValues.tokenName);
    setAmountAda(cleanValues.amountAda);
    setCreatedAt(cleanValues.createdAt);
    setErrors({});
  };
  const [airdropPoolRecord, setAirdropPoolRecord] =
    React.useState(airdropPoolModelProp);
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getAirdropPool.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getAirdropPool
        : airdropPoolModelProp;
      setAirdropPoolRecord(record);
    };
    queryData();
  }, [idProp, airdropPoolModelProp]);
  React.useEffect(resetStateValues, [airdropPoolRecord]);
  const validations = {
    owner: [],
    windowId: [{ type: "Required" }],
    tokenPolicyId: [],
    tokenName: [],
    amountAda: [{ type: "Required" }],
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
          windowId,
          tokenPolicyId: tokenPolicyId ?? null,
          tokenName: tokenName ?? null,
          amountAda,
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
            query: updateAirdropPool.replaceAll("__typename", ""),
            variables: {
              input: {
                id: airdropPoolRecord.id,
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
      {...getOverrideProps(overrides, "AirdropPoolUpdateForm")}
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
              windowId,
              tokenPolicyId,
              tokenName,
              amountAda,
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
        label="Window id"
        isRequired={true}
        isReadOnly={false}
        value={windowId}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              windowId: value,
              tokenPolicyId,
              tokenName,
              amountAda,
              createdAt,
            };
            const result = onChange(modelFields);
            value = result?.windowId ?? value;
          }
          if (errors.windowId?.hasError) {
            runValidationTasks("windowId", value);
          }
          setWindowId(value);
        }}
        onBlur={() => runValidationTasks("windowId", windowId)}
        errorMessage={errors.windowId?.errorMessage}
        hasError={errors.windowId?.hasError}
        {...getOverrideProps(overrides, "windowId")}
      ></TextField>
      <TextField
        label="Token policy id"
        isRequired={false}
        isReadOnly={false}
        value={tokenPolicyId}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              windowId,
              tokenPolicyId: value,
              tokenName,
              amountAda,
              createdAt,
            };
            const result = onChange(modelFields);
            value = result?.tokenPolicyId ?? value;
          }
          if (errors.tokenPolicyId?.hasError) {
            runValidationTasks("tokenPolicyId", value);
          }
          setTokenPolicyId(value);
        }}
        onBlur={() => runValidationTasks("tokenPolicyId", tokenPolicyId)}
        errorMessage={errors.tokenPolicyId?.errorMessage}
        hasError={errors.tokenPolicyId?.hasError}
        {...getOverrideProps(overrides, "tokenPolicyId")}
      ></TextField>
      <TextField
        label="Token name"
        isRequired={false}
        isReadOnly={false}
        value={tokenName}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              windowId,
              tokenPolicyId,
              tokenName: value,
              amountAda,
              createdAt,
            };
            const result = onChange(modelFields);
            value = result?.tokenName ?? value;
          }
          if (errors.tokenName?.hasError) {
            runValidationTasks("tokenName", value);
          }
          setTokenName(value);
        }}
        onBlur={() => runValidationTasks("tokenName", tokenName)}
        errorMessage={errors.tokenName?.errorMessage}
        hasError={errors.tokenName?.hasError}
        {...getOverrideProps(overrides, "tokenName")}
      ></TextField>
      <TextField
        label="Amount ada"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={amountAda}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              windowId,
              tokenPolicyId,
              tokenName,
              amountAda: value,
              createdAt,
            };
            const result = onChange(modelFields);
            value = result?.amountAda ?? value;
          }
          if (errors.amountAda?.hasError) {
            runValidationTasks("amountAda", value);
          }
          setAmountAda(value);
        }}
        onBlur={() => runValidationTasks("amountAda", amountAda)}
        errorMessage={errors.amountAda?.errorMessage}
        hasError={errors.amountAda?.hasError}
        {...getOverrideProps(overrides, "amountAda")}
      ></TextField>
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
              windowId,
              tokenPolicyId,
              tokenName,
              amountAda,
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
          isDisabled={!(idProp || airdropPoolModelProp)}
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
              !(idProp || airdropPoolModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
