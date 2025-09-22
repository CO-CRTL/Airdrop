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
import { getBond } from "./graphql/queries";
import { updateBond } from "./graphql/mutations";
const client = generateClient();
export default function BondUpdateForm(props) {
  const {
    id: idProp,
    bond: bondModelProp,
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
    bondedUserId: "",
    bondedUserName: "",
    isOnline: false,
    createdAt: "",
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [userId, setUserId] = React.useState(initialValues.userId);
  const [bondedUserId, setBondedUserId] = React.useState(
    initialValues.bondedUserId
  );
  const [bondedUserName, setBondedUserName] = React.useState(
    initialValues.bondedUserName
  );
  const [isOnline, setIsOnline] = React.useState(initialValues.isOnline);
  const [createdAt, setCreatedAt] = React.useState(initialValues.createdAt);
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = bondRecord
      ? { ...initialValues, ...bondRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setUserId(cleanValues.userId);
    setBondedUserId(cleanValues.bondedUserId);
    setBondedUserName(cleanValues.bondedUserName);
    setIsOnline(cleanValues.isOnline);
    setCreatedAt(cleanValues.createdAt);
    setErrors({});
  };
  const [bondRecord, setBondRecord] = React.useState(bondModelProp);
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getBond.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getBond
        : bondModelProp;
      setBondRecord(record);
    };
    queryData();
  }, [idProp, bondModelProp]);
  React.useEffect(resetStateValues, [bondRecord]);
  const validations = {
    owner: [],
    userId: [{ type: "Required" }],
    bondedUserId: [{ type: "Required" }],
    bondedUserName: [{ type: "Required" }],
    isOnline: [],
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
          userId,
          bondedUserId,
          bondedUserName,
          isOnline: isOnline ?? null,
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
            query: updateBond.replaceAll("__typename", ""),
            variables: {
              input: {
                id: bondRecord.id,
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
      {...getOverrideProps(overrides, "BondUpdateForm")}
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
              bondedUserId,
              bondedUserName,
              isOnline,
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
              bondedUserId,
              bondedUserName,
              isOnline,
              createdAt,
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
        label="Bonded user id"
        isRequired={true}
        isReadOnly={false}
        value={bondedUserId}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              bondedUserId: value,
              bondedUserName,
              isOnline,
              createdAt,
            };
            const result = onChange(modelFields);
            value = result?.bondedUserId ?? value;
          }
          if (errors.bondedUserId?.hasError) {
            runValidationTasks("bondedUserId", value);
          }
          setBondedUserId(value);
        }}
        onBlur={() => runValidationTasks("bondedUserId", bondedUserId)}
        errorMessage={errors.bondedUserId?.errorMessage}
        hasError={errors.bondedUserId?.hasError}
        {...getOverrideProps(overrides, "bondedUserId")}
      ></TextField>
      <TextField
        label="Bonded user name"
        isRequired={true}
        isReadOnly={false}
        value={bondedUserName}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              bondedUserId,
              bondedUserName: value,
              isOnline,
              createdAt,
            };
            const result = onChange(modelFields);
            value = result?.bondedUserName ?? value;
          }
          if (errors.bondedUserName?.hasError) {
            runValidationTasks("bondedUserName", value);
          }
          setBondedUserName(value);
        }}
        onBlur={() => runValidationTasks("bondedUserName", bondedUserName)}
        errorMessage={errors.bondedUserName?.errorMessage}
        hasError={errors.bondedUserName?.hasError}
        {...getOverrideProps(overrides, "bondedUserName")}
      ></TextField>
      <SwitchField
        label="Is online"
        defaultChecked={false}
        isDisabled={false}
        isChecked={isOnline}
        onChange={(e) => {
          let value = e.target.checked;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              bondedUserId,
              bondedUserName,
              isOnline: value,
              createdAt,
            };
            const result = onChange(modelFields);
            value = result?.isOnline ?? value;
          }
          if (errors.isOnline?.hasError) {
            runValidationTasks("isOnline", value);
          }
          setIsOnline(value);
        }}
        onBlur={() => runValidationTasks("isOnline", isOnline)}
        errorMessage={errors.isOnline?.errorMessage}
        hasError={errors.isOnline?.hasError}
        {...getOverrideProps(overrides, "isOnline")}
      ></SwitchField>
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
              userId,
              bondedUserId,
              bondedUserName,
              isOnline,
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
          isDisabled={!(idProp || bondModelProp)}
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
              !(idProp || bondModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
