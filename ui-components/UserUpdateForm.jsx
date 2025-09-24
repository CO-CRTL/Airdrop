/* eslint-disable */
"use client";
import * as React from "react";
import { Button, Flex, Grid, TextField } from "@aws-amplify/ui-react";
import { fetchByPath, getOverrideProps, validateField } from "./utils";
import { generateClient } from "aws-amplify/api";
import { getUser } from "./graphql/queries";
import { updateUser } from "./graphql/mutations";
const client = generateClient();
export default function UserUpdateForm(props) {
  const {
    id: idProp,
    user: userModelProp,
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
    email: "",
    username: "",
    profilePicture: "",
    totalCOEarned: "",
    totalClicks: "",
    totalSteps: "",
    onlineTime: "",
    cotOnlineCount: "",
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [email, setEmail] = React.useState(initialValues.email);
  const [username, setUsername] = React.useState(initialValues.username);
  const [profilePicture, setProfilePicture] = React.useState(
    initialValues.profilePicture
  );
  const [totalCOEarned, setTotalCOEarned] = React.useState(
    initialValues.totalCOEarned
  );
  const [totalClicks, setTotalClicks] = React.useState(
    initialValues.totalClicks
  );
  const [totalSteps, setTotalSteps] = React.useState(initialValues.totalSteps);
  const [onlineTime, setOnlineTime] = React.useState(initialValues.onlineTime);
  const [cotOnlineCount, setCotOnlineCount] = React.useState(
    initialValues.cotOnlineCount
  );
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = userRecord
      ? { ...initialValues, ...userRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setEmail(cleanValues.email);
    setUsername(cleanValues.username);
    setProfilePicture(cleanValues.profilePicture);
    setTotalCOEarned(cleanValues.totalCOEarned);
    setTotalClicks(cleanValues.totalClicks);
    setTotalSteps(cleanValues.totalSteps);
    setOnlineTime(cleanValues.onlineTime);
    setCotOnlineCount(cleanValues.cotOnlineCount);
    setErrors({});
  };
  const [userRecord, setUserRecord] = React.useState(userModelProp);
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getUser.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getUser
        : userModelProp;
      setUserRecord(record);
    };
    queryData();
  }, [idProp, userModelProp]);
  React.useEffect(resetStateValues, [userRecord]);
  const validations = {
    owner: [],
    email: [{ type: "Required" }],
    username: [],
    profilePicture: [],
    totalCOEarned: [],
    totalClicks: [],
    totalSteps: [],
    onlineTime: [],
    cotOnlineCount: [],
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
          email,
          username: username ?? null,
          profilePicture: profilePicture ?? null,
          totalCOEarned: totalCOEarned ?? null,
          totalClicks: totalClicks ?? null,
          totalSteps: totalSteps ?? null,
          onlineTime: onlineTime ?? null,
          cotOnlineCount: cotOnlineCount ?? null,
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
            query: updateUser.replaceAll("__typename", ""),
            variables: {
              input: {
                id: userRecord.id,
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
      {...getOverrideProps(overrides, "UserUpdateForm")}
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
              email,
              username,
              profilePicture,
              totalCOEarned,
              totalClicks,
              totalSteps,
              onlineTime,
              cotOnlineCount,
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
        label="Email"
        isRequired={true}
        isReadOnly={false}
        value={email}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              email: value,
              username,
              profilePicture,
              totalCOEarned,
              totalClicks,
              totalSteps,
              onlineTime,
              cotOnlineCount,
            };
            const result = onChange(modelFields);
            value = result?.email ?? value;
          }
          if (errors.email?.hasError) {
            runValidationTasks("email", value);
          }
          setEmail(value);
        }}
        onBlur={() => runValidationTasks("email", email)}
        errorMessage={errors.email?.errorMessage}
        hasError={errors.email?.hasError}
        {...getOverrideProps(overrides, "email")}
      ></TextField>
      <TextField
        label="Username"
        isRequired={false}
        isReadOnly={false}
        value={username}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username: value,
              profilePicture,
              totalCOEarned,
              totalClicks,
              totalSteps,
              onlineTime,
              cotOnlineCount,
            };
            const result = onChange(modelFields);
            value = result?.username ?? value;
          }
          if (errors.username?.hasError) {
            runValidationTasks("username", value);
          }
          setUsername(value);
        }}
        onBlur={() => runValidationTasks("username", username)}
        errorMessage={errors.username?.errorMessage}
        hasError={errors.username?.hasError}
        {...getOverrideProps(overrides, "username")}
      ></TextField>
      <TextField
        label="Profile picture"
        isRequired={false}
        isReadOnly={false}
        value={profilePicture}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture: value,
              totalCOEarned,
              totalClicks,
              totalSteps,
              onlineTime,
              cotOnlineCount,
            };
            const result = onChange(modelFields);
            value = result?.profilePicture ?? value;
          }
          if (errors.profilePicture?.hasError) {
            runValidationTasks("profilePicture", value);
          }
          setProfilePicture(value);
        }}
        onBlur={() => runValidationTasks("profilePicture", profilePicture)}
        errorMessage={errors.profilePicture?.errorMessage}
        hasError={errors.profilePicture?.hasError}
        {...getOverrideProps(overrides, "profilePicture")}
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
              owner,
              email,
              username,
              profilePicture,
              totalCOEarned: value,
              totalClicks,
              totalSteps,
              onlineTime,
              cotOnlineCount,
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
      <TextField
        label="Total clicks"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={totalClicks}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture,
              totalCOEarned,
              totalClicks: value,
              totalSteps,
              onlineTime,
              cotOnlineCount,
            };
            const result = onChange(modelFields);
            value = result?.totalClicks ?? value;
          }
          if (errors.totalClicks?.hasError) {
            runValidationTasks("totalClicks", value);
          }
          setTotalClicks(value);
        }}
        onBlur={() => runValidationTasks("totalClicks", totalClicks)}
        errorMessage={errors.totalClicks?.errorMessage}
        hasError={errors.totalClicks?.hasError}
        {...getOverrideProps(overrides, "totalClicks")}
      ></TextField>
      <TextField
        label="Total steps"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={totalSteps}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture,
              totalCOEarned,
              totalClicks,
              totalSteps: value,
              onlineTime,
              cotOnlineCount,
            };
            const result = onChange(modelFields);
            value = result?.totalSteps ?? value;
          }
          if (errors.totalSteps?.hasError) {
            runValidationTasks("totalSteps", value);
          }
          setTotalSteps(value);
        }}
        onBlur={() => runValidationTasks("totalSteps", totalSteps)}
        errorMessage={errors.totalSteps?.errorMessage}
        hasError={errors.totalSteps?.hasError}
        {...getOverrideProps(overrides, "totalSteps")}
      ></TextField>
      <TextField
        label="Online time"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={onlineTime}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture,
              totalCOEarned,
              totalClicks,
              totalSteps,
              onlineTime: value,
              cotOnlineCount,
            };
            const result = onChange(modelFields);
            value = result?.onlineTime ?? value;
          }
          if (errors.onlineTime?.hasError) {
            runValidationTasks("onlineTime", value);
          }
          setOnlineTime(value);
        }}
        onBlur={() => runValidationTasks("onlineTime", onlineTime)}
        errorMessage={errors.onlineTime?.errorMessage}
        hasError={errors.onlineTime?.hasError}
        {...getOverrideProps(overrides, "onlineTime")}
      ></TextField>
      <TextField
        label="Cot online count"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={cotOnlineCount}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture,
              totalCOEarned,
              totalClicks,
              totalSteps,
              onlineTime,
              cotOnlineCount: value,
            };
            const result = onChange(modelFields);
            value = result?.cotOnlineCount ?? value;
          }
          if (errors.cotOnlineCount?.hasError) {
            runValidationTasks("cotOnlineCount", value);
          }
          setCotOnlineCount(value);
        }}
        onBlur={() => runValidationTasks("cotOnlineCount", cotOnlineCount)}
        errorMessage={errors.cotOnlineCount?.errorMessage}
        hasError={errors.cotOnlineCount?.hasError}
        {...getOverrideProps(overrides, "cotOnlineCount")}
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
          isDisabled={!(idProp || userModelProp)}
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
              !(idProp || userModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
