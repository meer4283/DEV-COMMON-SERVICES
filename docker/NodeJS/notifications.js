// config
const port = 3000;

// load libraries
var express = require('express');
var socket = require('socket.io');
var socketioJwt = require('socketio-jwt');
var bodyParser = require('body-parser');
var winston = require('winston');
require('dotenv').config({path:__dirname+'/./../../.env'});
var cors = require('cors');

// init app
var app = express();
//app.use(cors());
var server = app.listen(port, function() {
    console.log('App running on port: ' + port);
});

var io = socket.listen(server);
/**
 * There is an usse with secret: process.env.JWT_SECRET, its not dynamcially getting the code
 */
io.use(socketioJwt.authorize({
    secret: 'qwertyuiopasdfghjklzxcvbnm123456',
    //secret: process.env.JWT_SECRET,
    handshake: true,
    //auth_header_required: true

    
  }));
  
var users = {};

// support parsing encoded bodies in post data
app.use(bodyParser.urlencoded({
    extended: true
}));



const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  defaultMeta: { service: 'user-service' },
  transports: [
    //
    // - Write to all logs with level `info` and below to `combined.log`
    // - Write all logs error (and below) to `error.log`.
    //
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});


if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}




io.on('connection', function(socket) {

    logger.info("New connection: " + socket.client.id);

socket.on('disconnect', function() {

    var disconnected = null;
    var disconnectedIndex = null;
    // Gets user key and socket index in key array to be deleted
    for(var userId in users) {
        let index = users[userId].map(userSocket => userSocket.client.id).indexOf(socket.client.id);
        if(index != -1) {
            disconnected = userId;
            disconnectedIndex = index;
            break;
        }
    }
    // Socket in array was not found as userId event was not emitted from client
    if (disconnectedIndex == null) {
        winston.info("Index of user in array not found");
        return;
    }
    //Deletes socket from user array, if size ==0 deletes key in users
    logger.info(users[disconnected][disconnectedIndex].client.id + " Disconnected");
    users[disconnected].splice(disconnectedIndex, 1);
    if(users[disconnected].length == 0) {
        winston.info("All user sockets closed, Deleting User from users object");
        delete users[disconnected];
    }

});

// Stores the socket id of a user in an array indexed by user ids
socket.on('userId', function(data) {
    logger.info('Storing socket data for user with  ID: ' + data);
    if(data in users) {
        users[data].push(socket);
    } else {
        users[data] = [socket];
    }

});

socket.on('join', function(channel) {
    socket.join(channel);
});
});



app.get('/', function (req, res) {

    res.send('Running!')
});

app.post('/notifications', function (req, res) {
    winston.info(req.body);
    winston.info(req.body.user_ids);
    if ('object' == typeof req.body.user_ids) {
        req.body.user_ids.forEach(function(userId) {

            // user not connected?
            if (!(userId in users)) {
                winston.info(userId + ' is not connected');
                return;
            }
            //Emits to all sockets the user has connected with
            users[userId].forEach(function(socket) {
                logger.info("Emitting a " + req.body.type + " Event To " + userId + "On Socket " + socket.id);
                io.to(socket.id).emit(req.body.type, req.body.data);
            });

        });
    }

    res.json({
        result: 'success'
    });
});

app.get('/online', function (req, res) {

    res.json({
        result: 'success',
        users: Object.keys(users)
    });
});

app.get('/is-online/:username', function (req, res) {

    var isOnline = req.params.username in users;

    res.json({
        result: 'success',
        isOnline: isOnline
    });
});


