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
import { getCircleOfTrustMember } from "./graphql/queries";
import { updateCircleOfTrustMember } from "./graphql/mutations";
const client = generateClient();
export default function CircleOfTrustMemberUpdateForm(props) {
  const {
    id: idProp,
    circleOfTrustMember: circleOfTrustMemberModelProp,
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
    memberId: "",
    memberName: "",
    isOnline: false,
    addedAt: "",
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [userId, setUserId] = React.useState(initialValues.userId);
  const [memberId, setMemberId] = React.useState(initialValues.memberId);
  const [memberName, setMemberName] = React.useState(initialValues.memberName);
  const [isOnline, setIsOnline] = React.useState(initialValues.isOnline);
  const [addedAt, setAddedAt] = React.useState(initialValues.addedAt);
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = circleOfTrustMemberRecord
      ? { ...initialValues, ...circleOfTrustMemberRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setUserId(cleanValues.userId);
    setMemberId(cleanValues.memberId);
    setMemberName(cleanValues.memberName);
    setIsOnline(cleanValues.isOnline);
    setAddedAt(cleanValues.addedAt);
    setErrors({});
  };
  const [circleOfTrustMemberRecord, setCircleOfTrustMemberRecord] =
    React.useState(circleOfTrustMemberModelProp);
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getCircleOfTrustMember.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getCircleOfTrustMember
        : circleOfTrustMemberModelProp;
      setCircleOfTrustMemberRecord(record);
    };
    queryData();
  }, [idProp, circleOfTrustMemberModelProp]);
  React.useEffect(resetStateValues, [circleOfTrustMemberRecord]);
  const validations = {
    owner: [],
    userId: [{ type: "Required" }],
    memberId: [{ type: "Required" }],
    memberName: [{ type: "Required" }],
    isOnline: [],
    addedAt: [{ type: "Required" }],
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
          memberId,
          memberName,
          isOnline: isOnline ?? null,
          addedAt,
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
            query: updateCircleOfTrustMember.replaceAll("__typename", ""),
            variables: {
              input: {
                id: circleOfTrustMemberRecord.id,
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
      {...getOverrideProps(overrides, "CircleOfTrustMemberUpdateForm")}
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
              memberId,
              memberName,
              isOnline,
              addedAt,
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
              memberId,
              memberName,
              isOnline,
              addedAt,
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
        label="Member id"
        isRequired={true}
        isReadOnly={false}
        value={memberId}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              memberId: value,
              memberName,
              isOnline,
              addedAt,
            };
            const result = onChange(modelFields);
            value = result?.memberId ?? value;
          }
          if (errors.memberId?.hasError) {
            runValidationTasks("memberId", value);
          }
          setMemberId(value);
        }}
        onBlur={() => runValidationTasks("memberId", memberId)}
        errorMessage={errors.memberId?.errorMessage}
        hasError={errors.memberId?.hasError}
        {...getOverrideProps(overrides, "memberId")}
      ></TextField>
      <TextField
        label="Member name"
        isRequired={true}
        isReadOnly={false}
        value={memberName}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              memberId,
              memberName: value,
              isOnline,
              addedAt,
            };
            const result = onChange(modelFields);
            value = result?.memberName ?? value;
          }
          if (errors.memberName?.hasError) {
            runValidationTasks("memberName", value);
          }
          setMemberName(value);
        }}
        onBlur={() => runValidationTasks("memberName", memberName)}
        errorMessage={errors.memberName?.errorMessage}
        hasError={errors.memberName?.hasError}
        {...getOverrideProps(overrides, "memberName")}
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
              memberId,
              memberName,
              isOnline: value,
              addedAt,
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
        label="Added at"
        isRequired={true}
        isReadOnly={false}
        type="datetime-local"
        value={addedAt && convertToLocal(new Date(addedAt))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              memberId,
              memberName,
              isOnline,
              addedAt: value,
            };
            const result = onChange(modelFields);
            value = result?.addedAt ?? value;
          }
          if (errors.addedAt?.hasError) {
            runValidationTasks("addedAt", value);
          }
          setAddedAt(value);
        }}
        onBlur={() => runValidationTasks("addedAt", addedAt)}
        errorMessage={errors.addedAt?.errorMessage}
        hasError={errors.addedAt?.hasError}
        {...getOverrideProps(overrides, "addedAt")}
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
          isDisabled={!(idProp || circleOfTrustMemberModelProp)}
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
              !(idProp || circleOfTrustMemberModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
