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
import { getWalletConnection } from "./graphql/queries";
import { updateWalletConnection } from "./graphql/mutations";
const client = generateClient();
export default function WalletConnectionUpdateForm(props) {
  const {
    id: idProp,
    walletConnection: walletConnectionModelProp,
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
    walletAddress: "",
    isConnected: false,
    connectedAt: "",
    lastTransactionHash: "",
    expiresAt: "",
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [userId, setUserId] = React.useState(initialValues.userId);
  const [walletAddress, setWalletAddress] = React.useState(
    initialValues.walletAddress
  );
  const [isConnected, setIsConnected] = React.useState(
    initialValues.isConnected
  );
  const [connectedAt, setConnectedAt] = React.useState(
    initialValues.connectedAt
  );
  const [lastTransactionHash, setLastTransactionHash] = React.useState(
    initialValues.lastTransactionHash
  );
  const [expiresAt, setExpiresAt] = React.useState(initialValues.expiresAt);
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = walletConnectionRecord
      ? { ...initialValues, ...walletConnectionRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setUserId(cleanValues.userId);
    setWalletAddress(cleanValues.walletAddress);
    setIsConnected(cleanValues.isConnected);
    setConnectedAt(cleanValues.connectedAt);
    setLastTransactionHash(cleanValues.lastTransactionHash);
    setExpiresAt(cleanValues.expiresAt);
    setErrors({});
  };
  const [walletConnectionRecord, setWalletConnectionRecord] = React.useState(
    walletConnectionModelProp
  );
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getWalletConnection.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getWalletConnection
        : walletConnectionModelProp;
      setWalletConnectionRecord(record);
    };
    queryData();
  }, [idProp, walletConnectionModelProp]);
  React.useEffect(resetStateValues, [walletConnectionRecord]);
  const validations = {
    owner: [],
    userId: [{ type: "Required" }],
    walletAddress: [{ type: "Required" }],
    isConnected: [],
    connectedAt: [],
    lastTransactionHash: [],
    expiresAt: [],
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
          walletAddress,
          isConnected: isConnected ?? null,
          connectedAt: connectedAt ?? null,
          lastTransactionHash: lastTransactionHash ?? null,
          expiresAt: expiresAt ?? null,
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
            query: updateWalletConnection.replaceAll("__typename", ""),
            variables: {
              input: {
                id: walletConnectionRecord.id,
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
      {...getOverrideProps(overrides, "WalletConnectionUpdateForm")}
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
              walletAddress,
              isConnected,
              connectedAt,
              lastTransactionHash,
              expiresAt,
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
              walletAddress,
              isConnected,
              connectedAt,
              lastTransactionHash,
              expiresAt,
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
        label="Wallet address"
        isRequired={true}
        isReadOnly={false}
        value={walletAddress}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              walletAddress: value,
              isConnected,
              connectedAt,
              lastTransactionHash,
              expiresAt,
            };
            const result = onChange(modelFields);
            value = result?.walletAddress ?? value;
          }
          if (errors.walletAddress?.hasError) {
            runValidationTasks("walletAddress", value);
          }
          setWalletAddress(value);
        }}
        onBlur={() => runValidationTasks("walletAddress", walletAddress)}
        errorMessage={errors.walletAddress?.errorMessage}
        hasError={errors.walletAddress?.hasError}
        {...getOverrideProps(overrides, "walletAddress")}
      ></TextField>
      <SwitchField
        label="Is connected"
        defaultChecked={false}
        isDisabled={false}
        isChecked={isConnected}
        onChange={(e) => {
          let value = e.target.checked;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              walletAddress,
              isConnected: value,
              connectedAt,
              lastTransactionHash,
              expiresAt,
            };
            const result = onChange(modelFields);
            value = result?.isConnected ?? value;
          }
          if (errors.isConnected?.hasError) {
            runValidationTasks("isConnected", value);
          }
          setIsConnected(value);
        }}
        onBlur={() => runValidationTasks("isConnected", isConnected)}
        errorMessage={errors.isConnected?.errorMessage}
        hasError={errors.isConnected?.hasError}
        {...getOverrideProps(overrides, "isConnected")}
      ></SwitchField>
      <TextField
        label="Connected at"
        isRequired={false}
        isReadOnly={false}
        type="datetime-local"
        value={connectedAt && convertToLocal(new Date(connectedAt))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              walletAddress,
              isConnected,
              connectedAt: value,
              lastTransactionHash,
              expiresAt,
            };
            const result = onChange(modelFields);
            value = result?.connectedAt ?? value;
          }
          if (errors.connectedAt?.hasError) {
            runValidationTasks("connectedAt", value);
          }
          setConnectedAt(value);
        }}
        onBlur={() => runValidationTasks("connectedAt", connectedAt)}
        errorMessage={errors.connectedAt?.errorMessage}
        hasError={errors.connectedAt?.hasError}
        {...getOverrideProps(overrides, "connectedAt")}
      ></TextField>
      <TextField
        label="Last transaction hash"
        isRequired={false}
        isReadOnly={false}
        value={lastTransactionHash}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              walletAddress,
              isConnected,
              connectedAt,
              lastTransactionHash: value,
              expiresAt,
            };
            const result = onChange(modelFields);
            value = result?.lastTransactionHash ?? value;
          }
          if (errors.lastTransactionHash?.hasError) {
            runValidationTasks("lastTransactionHash", value);
          }
          setLastTransactionHash(value);
        }}
        onBlur={() =>
          runValidationTasks("lastTransactionHash", lastTransactionHash)
        }
        errorMessage={errors.lastTransactionHash?.errorMessage}
        hasError={errors.lastTransactionHash?.hasError}
        {...getOverrideProps(overrides, "lastTransactionHash")}
      ></TextField>
      <TextField
        label="Expires at"
        isRequired={false}
        isReadOnly={false}
        type="datetime-local"
        value={expiresAt && convertToLocal(new Date(expiresAt))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              walletAddress,
              isConnected,
              connectedAt,
              lastTransactionHash,
              expiresAt: value,
            };
            const result = onChange(modelFields);
            value = result?.expiresAt ?? value;
          }
          if (errors.expiresAt?.hasError) {
            runValidationTasks("expiresAt", value);
          }
          setExpiresAt(value);
        }}
        onBlur={() => runValidationTasks("expiresAt", expiresAt)}
        errorMessage={errors.expiresAt?.errorMessage}
        hasError={errors.expiresAt?.hasError}
        {...getOverrideProps(overrides, "expiresAt")}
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
          isDisabled={!(idProp || walletConnectionModelProp)}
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
              !(idProp || walletConnectionModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
