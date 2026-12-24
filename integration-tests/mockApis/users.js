const { stubFor, getFor } = require('./wiremock')

const stubHealth = (status = 200) =>
    stubFor({
        request: {
            method: 'GET',
            urlPath: '/users/health/ping',
        },
        response: {
            status,
            headers: {
                'Content-Type': 'application/json;charset=UTF-8',
            },
            fixedDelayMilliseconds: status === 500 ? 5000 : '',
        },
    })

const stubUser = (user = 'ITAG_USER', activeCaseLoadId = 'MDI') => {
    return stubUserNoDefaults(user, activeCaseLoadId);
}

const stubUserNoDefaults = (user, activeCaseLoadId) => {
    return stubFor({
        request: {
            method: 'GET',
            url: `/users/users/${encodeURI(user)}`,
        },
        response: {
            status: 200,
            headers: {
                'Content-Type': 'application/json;charset=UTF-8',
            },
            jsonBody: {
                user_name: user,
                staffId: 231232,
                username: user,
                active: true,
                name: `${user} name`,
                authSource: 'nomis',
                activeCaseLoadId,
            },
        },
    })
}

const stubUserMe = (username = 'ITAG_USER', staffId = 12345, name = 'James Stuart', caseload = 'MDI') => {
    return stubUserMeNoDefaults(username, staffId, name, caseload);
}

const stubUserMeNoDefaults = (username, staffId, name, caseload) =>
    Promise.all([
        getFor({
            urlPath: '/users/users/me',
            body: {
                firstName: 'JAMES',
                lastName: 'STUART',
                name,
                username,
                activeCaseLoadId: caseload,
                staffId,
            },
        }),
        getFor({
            urlPath: '/users/users/me/caseloads',
            body: {
                username,
                active: true,
                accountType: 'GENERAL',
                activeCaseload: caseload ? { id: caseload, name: caseload, function: 'GENERAL' } : null,
                caseloads: [],
            },
        }),
    ])

const stubEmail = (username) =>
    stubFor({
        request: {
            method: 'GET',
            url: `/users/users/${encodeURI(username)}/email`,
        },
        response: {
            status: 200,
            headers: {
                'Content-Type': 'application/json;charset=UTF-8',
            },
            jsonBody: {
                username,
                email: `${username}@gov.uk`,
            },
        },
    })

module.exports = {
    stubHealth,
    stubUserMe,
    stubUserMeNoDefaults,
    stubUser,
    stubUserNoDefaults,
    stubEmail,
}
